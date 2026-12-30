// 로그인 전 첫 화면의 움직임 (DESIGN.md Motion): 스크롤하면 나오고, 끄거나 못 쓰는 사람에게는 처음부터 다 보인다.
import { anonTest as test, expect, type Page } from './fixtures'

test.use({ locale: 'ko-KR', viewport: { width: 1280, height: 800 } })

const values = (page: Page) => page.locator('[data-read-value]').allTextContents()
const waiting = (page: Page) => page.locator('[data-scene="wait"], [data-read-line][data-out]')

test('scrolling runs the code line by line, and back', async ({ page }) => {
  await page.goto('/login')
  await expect(page.locator('[data-read]')).toHaveAttribute('data-live')
  expect(await values(page)).toEqual([])
  const top = await page.locator('.read-run').evaluate((e) => e.getBoundingClientRect().top + scrollY)
  const height = await page.locator('.read-run').evaluate((e) => e.clientHeight)
  await page.evaluate((y) => scrollTo(0, y), top + height * 0.2)
  await expect(page.locator('[data-read-line][data-at]')).toHaveCount(1)
  await expect(waiting(page).and(page.locator('[data-read-line]'))).toHaveCount(0)
  await page.evaluate((y) => scrollTo(0, y), top + height - 700)
  await expect.poll(() => values(page)).toEqual(['0', '5000', '12700'])
  await expect(page.locator('.read-output')).not.toHaveAttribute('data-out')
  await page.evaluate((y) => scrollTo(0, y), top - 700)
  await expect.poll(() => values(page)).toEqual([])
})

test('jumping to the end leaves nothing hidden', async ({ page }) => {
  await page.goto('/login')
  await expect(waiting(page).first()).toBeAttached()
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  await expect(waiting(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: '첫 레슨 시작하기' })).toBeInViewport()
})

test('reduced motion shows everything at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/login')
  await page.waitForLoadState('networkidle')
  await expect(waiting(page)).toHaveCount(0)
  expect(await values(page)).toEqual(['0', '5000', '12700'])
  await expect(page.getByText('스크롤하면')).toBeHidden()
  await expect(page.getByText('뜻을 몰라도')).toBeVisible()
})

test.describe('without scripts', () => {
  test.use({ javaScriptEnabled: false })
  test('the page is complete', async ({ page }) => {
    await page.goto('/login')
    await expect(waiting(page)).toHaveCount(0)
    expect(await values(page)).toEqual(['0', '5000', '12700'])
    await expect(page.getByText('스크롤하면')).toBeHidden()
    await expect(page.locator('[data-path]')).toHaveCount(10)
  })
})

test('reading question answers each choice', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: '가격을 모두 더해요' }).click()
  await expect(page.getByRole('status').filter({ hasText: '한 번 더 나눠요' })).toBeVisible()
  await page.getByRole('button', { name: '가격의 평균을 내요' }).click()
  await expect(page.getByRole('status').filter({ hasText: '맞아요' })).toBeVisible()
})

for (const width of [390, 768, 1280, 1920])
  test(`no sideways scrolling at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/login')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  })
