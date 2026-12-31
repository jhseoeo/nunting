// 보던 화면을 기억하고 이어서 여는 것. 뒤로 가기와 탭을 닫을 때의 저장은 엔진마다 달라서 세 브라우저로 돌린다.
// TypeScript의 erased-types는 카드 둘에 문제 넷(6화면)이고, Go의 functions는 고르는 카드 하나에 출력 예측 하나다.
import { expect, test, type Page } from './fixtures'
import { finishMaps, passDays } from './lesson-helpers'

test.use({ locale: 'ko-KR' })
test.setTimeout(40_000) // 실행기를 기다리지 않는다

const TS = '/learn/typescript/types/erased-types'
const MAPS = '/learn/go/basics/maps'
const FUNCTIONS = '/learn/go/reading/functions'
const screen = (page: Page) => page.locator('[data-step]:not([hidden])')
const count = (page: Page) => page.locator('[data-lesson-belt]').getByText(/^\d+ \/ \d+$/)
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const place = (page: Page) => page.locator('[data-last-place]')
const row = (page: Page, href: string) => page.locator(`ol a[href="${href}"]`)
const lead = (page: Page) => page.locator('[data-lead]') // 메인의 카드
const resume = (page: Page) => page.locator('[data-todo]').getByRole('link', { name: /이어서 하기/ })

// 화면 하나를 넘기고 그 화면이 저장될 때까지 기다린다.
async function turn(page: Page, name: string, screenId: string | null) {
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/place') && r.request().postDataJSON().screen === screenId)
  await press(page, name)
  expect((await saved).status()).toBe(204)
}

async function open(page: Page, href: string, n: string) {
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/place'))
  await page.goto(href)
  await saved
  await expect(count(page)).toHaveText(n)
}

test('a newcomer sees the first lesson and nothing to resume', async ({ page }) => {
  await page.goto('/learn/go')
  await expect(page.locator('[data-todo]').getByRole('link')).toHaveText(['map부터 시작'])
  await expect(place(page)).toHaveCount(0)
  await expect(page.locator('[data-place]')).toHaveCount(0)
  await page.locator('[data-todo]').getByRole('link').click()
  await expect(count(page)).toHaveText('1 / 5')
  await expect(page.getByRole('button', { name: '처음부터 보기' })).toHaveCount(0)
})

test('a card that was only read is where the lesson opens again, from home, the list and another lesson', async ({ page }) => {
  await open(page, TS, '1 / 6')
  await turn(page, '다음', 'card.erased-types.002')

  await test.step('메인과 목록이 어디까지 봤는지 말하고, 한 번 누르면 그 화면이다', async () => {
    await page.goto('/')
    await expect(lead(page)).toContainText('6화면 중 2번째')
    await lead(page).getByRole('link').click()
    await expect(count(page)).toHaveText('2 / 6')
    await page.goto('/learn/typescript')
    await expect(place(page)).toHaveText(/ 레슨의 6화면 중 2번째를 보고 있었어요\.$/)
    await expect(row(page, TS).locator('[data-place]')).toContainText('보던 레슨 2 / 6')
    await resume(page).click()
    await expect(count(page)).toHaveText('2 / 6')
    await expect(screen(page)).toHaveAttribute('data-step', 'card.erased-types.002')
  })

  await test.step('새로고침해도 그대로다', async () => {
    await page.reload()
    await expect(screen(page)).toHaveAttribute('data-step', 'card.erased-types.002')
  })

  await test.step('다른 레슨을 보고 와도 레슨마다 따로 남아 있다', async () => {
    await open(page, MAPS, '1 / 5')
    await turn(page, '다음', 'quiz.maps.001')
    await page.goto('/')
    await expect(lead(page)).toContainText('5화면 중 2번째')
    await page.goto('/learn/go')
    await expect(place(page)).toHaveText('map 레슨의 5화면 중 2번째를 보고 있었어요.')
    await page.goto('/learn/typescript')
    await row(page, TS).click()
    await expect(count(page)).toHaveText('2 / 6')
    await page.goto('/learn/go')
    await row(page, MAPS).click()
    await expect(count(page)).toHaveText('2 / 5')
  })
})

test('what was picked on a card and answered in a problem is still open', async ({ page }) => {
  await open(page, FUNCTIONS, '1 / 2')
  const pick = async (id: string) => {
    const box = page.locator(`[data-step="${id}"]`)
    await box.locator('button[data-result]').first().click()
    await expect(box.locator('[data-outcome]')).toBeVisible()
  }
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/place') && 'card.functions.001' in r.request().postDataJSON().cards)
  await pick('card.functions.001')
  await saved
  await page.goto('/learn/go')
  await page.goto(FUNCTIONS)
  await expect(screen(page).locator('[data-outcome]')).toBeVisible()
  await expect(page.getByRole('button', { name: '다음' })).toHaveClass(/btn-primary/)

  await turn(page, '다음', 'quiz.functions.001')
  const recorded = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes(FUNCTIONS))
  await pick('quiz.functions.001')
  await recorded
  await page.goto(FUNCTIONS)
  await expect(count(page)).toHaveText('2 / 2')
  await expect(screen(page).locator('[data-outcome]')).toBeVisible()
  await press(page, '이전')
  await expect(screen(page).locator('[data-outcome]')).toBeVisible() // 앞 화면에서 고른 것도 남아 있다
})

test('the same account picks up in a new browser', async ({ page, user, browser, baseURL }) => {
  await open(page, TS, '1 / 6')
  await turn(page, '다음', 'card.erased-types.002')
  const other = await browser.newContext({ locale: 'ko-KR', storageState: { cookies: [], origins: [] } })
  const r = await other.request.post(`${baseURL}/api/auth/sign-in/email`, { data: { email: user.email, password: 'e2e-password-123' }, headers: { origin: baseURL! } })
  expect(r.ok(), await r.text()).toBe(true)
  const there = await other.newPage()
  await there.goto(`${baseURL}/`)
  await lead(there).getByRole('link').click()
  await expect(count(there)).toHaveText('2 / 6')

  // 두 화면을 같이 열어 두면 나중에 본 쪽이 남는다. 새로고침한 탭은 보던 자리 그대로다.
  await turn(there, '다음', 'quiz.erased-types.001')
  await page.reload()
  await expect(count(page)).toHaveText('2 / 6')
  await turn(there, '다음', 'review.erased-types.002')
  await page.goto('/')
  await expect(lead(page)).toContainText('6화면 중 4번째')
  await other.close()
})

test('turning every page does not finish the lesson, and answering does', async ({ page }) => {
  await open(page, FUNCTIONS, '1 / 2')
  await turn(page, '다음', 'quiz.functions.001')
  await turn(page, '다음', null)
  await expect(page.locator('[data-unsolved]')).toHaveText('아직 푼 문제가 없어요. 하나라도 풀면 완료로 표시돼요.')
  // 다시 열면 끝 화면이고, 거기서 안 푼 문제로 간다.
  await page.goto('/learn/go')
  await page.goto(FUNCTIONS)
  await page.locator('[data-recap] button').click()
  await screen(page).locator('button[data-result]').first().click()
  const done = page.waitForRequest((r) => r.url().endsWith('/api/place') && r.postDataJSON().done)
  await press(page, '끝 화면으로')
  await done
  await expect(page.locator('[data-unsolved]')).toHaveCount(0)
})

test('going back in a finished lesson keeps it finished', async ({ page }) => {
  await finishMaps(page)
  await expect(resume(page)).toHaveCount(0) // 다 끝낸 사람
  await expect(place(page)).toHaveCount(0)
  const review = await page.locator('[data-next-review]').textContent()

  await test.step('끝낸 레슨은 처음부터 새로 열린다', async () => {
    await row(page, MAPS).click()
    await expect(count(page)).toHaveText('1 / 5')
    await turn(page, '다음', 'quiz.maps.001')
    await expect(screen(page).locator('[data-outcome]')).toHaveCount(0)
    await turn(page, '다음', 'write.maps.001')
    await turn(page, '이전', 'quiz.maps.001')
  })

  await test.step('다시 보던 자리와 완료가 함께 보이고 복습 날짜는 그대로다', async () => {
    await page.goto('/learn/go')
    await expect(row(page, MAPS).getByRole('img', { name: '완료' })).toBeVisible()
    await expect(row(page, MAPS).locator('[data-place]')).toContainText('2 / 5')
    await expect(page.locator('[data-next-review]')).toHaveText(review!)
    await resume(page).click()
    await expect(count(page)).toHaveText('2 / 5')
  })
})

// 복습은 오늘 복습에서만 한다. 며칠 전에 푼 map 문제가 다른 레슨 끝에 붙으면 그 언어를 처음 보는 사람이 모르는 문제를 만난다.
test('a lesson shows only its own screens when problems of another lesson are due', async ({ page, user }) => {
  test.skip(!!process.env.PROLANG_E2E_BASE_URL, 'needs the server that playwright.config.ts starts')
  await finishMaps(page)
  await passDays(page, user.email, 4)
  const steps = () => page.locator('[data-step]').evaluateAll((all) => all.map((s) => (s as HTMLElement).dataset.step))

  await open(page, FUNCTIONS, '1 / 2')
  expect(await steps()).toEqual(['card.functions.001', 'quiz.functions.001'])
  await turn(page, '다음', 'quiz.functions.001')
  await screen(page).locator('button[data-result]').first().click()
  await turn(page, '다음', null)
  await expect(page.getByText('레슨 끝', { exact: true })).toBeVisible()
  await expect(page.locator('[data-recap] li')).toHaveCount(1)

  await open(page, MAPS, '1 / 5') // 끝낸 레슨을 다시 열어도 같다
  await open(page, TS, '1 / 6')

  await page.goto('/learn/go')
  await page.getByRole('link', { name: /오늘 복습 \d개 풀기/ }).click()
  await expect(page).toHaveURL(/\/today\?step=1$/)
  expect((await steps()).sort()).toEqual(['review.slice-window.001', 'review.zero-value.001']) // 앞 레슨에서 배운 것의 다른 문제
})

test('the lesson can be read again from the start', async ({ page }) => {
  await open(page, `${MAPS}?step=4`, '4 / 5')
  await turn(page, '처음부터 보기', 'card.maps.001')
  await expect(count(page)).toHaveText('1 / 5')
  await expect(page.getByRole('button', { name: '처음부터 보기' })).toHaveCount(0)
  await page.goto('/')
  await expect(lead(page)).toContainText('5화면 중 1번째')
})

test('browser back and forward land on what was last seen', async ({ page }) => {
  await page.goto('/learn/go')
  await row(page, MAPS).click()
  await expect(count(page)).toHaveText('1 / 5')
  await turn(page, '다음', 'quiz.maps.001')
  const recorded = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes(MAPS))
  await screen(page).locator('button[data-result]').first().click()
  await recorded
  await page.goBack() // 앞 화면이 아니라 레슨을 열기 전으로 간다
  await expect(page).toHaveURL(/\/learn\/go$/)
  await expect(place(page)).toContainText('5화면 중 2번째')
  await page.goForward()
  await expect(count(page)).toHaveText('2 / 5')
  await expect(screen(page).locator('[data-outcome]')).toBeVisible()
})

test('leaving right after turning pages keeps the last one', async ({ page }) => {
  await open(page, MAPS, '1 / 5')
  for (let i = 0; i < 3; i++) await press(page, '다음')
  await page.goto('about:blank')
  await expect(async () => {
    await page.goto('/learn/go')
    await expect(place(page)).toContainText('5화면 중 4번째', { timeout: 1000 })
  }).toPass()
})

test('pages turn while saving fails, and the place is saved once it works', async ({ page }) => {
  let broken = true
  await page.route('**/api/place', (route) => (broken ? route.fulfill({ status: 500 }) : route.continue()))
  await page.goto(MAPS)
  for (const n of ['2 / 5', '3 / 5']) {
    await press(page, '다음')
    await expect(count(page)).toHaveText(n)
  }
  broken = false
  await page.waitForResponse((r) => r.url().endsWith('/api/place') && r.status() === 204)
  await page.goto('/')
  await expect(lead(page)).toContainText('5화면 중 3번째')
})
