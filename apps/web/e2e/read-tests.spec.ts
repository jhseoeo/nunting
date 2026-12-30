// 코드 칸에 있는 테스트를 그 자리에서 고쳐 돌리기와, 접어 둔 질문. Chromium, WebKit, Firefox에서 돈다.
// 회차 tests: 1 카드(fee.go, fee_test.go), 2 테스트까지 함께 보는 리뷰(Go만). fixture의 outline에는 없다(does.spec.ts와 같다).
import { expect, test, type Page } from './fixtures'

test.use({ locale: 'ko-KR' })

const visible = (page: Page) => page.locator('[data-step]:visible')
const row = (page: Page, n: number) => visible(page).locator('.cm-content .cm-line').nth(n - 1)
const output = (page: Page) => visible(page).getByTestId('run-text')
const run = (page: Page) => visible(page).getByRole('button', { name: '실행', exact: true })
const fold = (page: Page, ask: string) => visible(page).locator('details', { hasText: ask })

async function replaceLine(page: Page, n: number, text: string) {
  await row(page, n).click()
  await page.keyboard.press('Home')
  await page.keyboard.press('Shift+End')
  await page.keyboard.type(text)
}

test('running a file with a test runs the test, and an edited one fails on the spot', async ({ page }) => {
  await page.goto('/learn/go/reading/tests')
  await expect(visible(page).getByText('이 테스트는 Fee에 무엇을 넣나요?')).toBeVisible()
  await run(page).click()
  await expect(output(page)).toContainText('--- PASS: TestFee', { timeout: 90_000 })
  await expect(output(page)).toContainText('=== RUN   TestFee')

  await visible(page).getByRole('tab', { name: 'fee_test.go' }).click()
  await expect(row(page, 6)).toHaveText('\tgot := Fee(40)')
  await replaceLine(page, 6, 'got := Fee(30)')
  await page.keyboard.press('ControlOrMeta+Enter')
  await expect(output(page)).toContainText('--- FAIL: TestFee', { timeout: 30_000 })
  await expect(output(page)).toContainText('Fee(40) = 5, want 0')
  await expect(output(page)).toHaveAttribute('data-passed', 'false')

  // 실패한 자리를 누르면 테스트의 그 줄로 간다
  await visible(page).getByRole('tab', { name: 'fee.go' }).click()
  await output(page).getByRole('button', { name: 'fee_test.go:9' }).click()
  await expect(visible(page).getByRole('tab', { name: 'fee_test.go' })).toHaveAttribute('aria-selected', 'true')
  await expect(visible(page).locator('[data-pointed]')).toContainText('t.Errorf')

  // 컴파일되지 않는 테스트는 컴파일 에러가 그대로 나온다
  await replaceLine(page, 6, 'got := Fee()')
  await page.keyboard.press('ControlOrMeta+Enter')
  await expect(output(page)).toContainText('fee_test.go:6:', { timeout: 30_000 })
})

for (const [language, file, name] of [
  ['typescript', 'main.test.ts', 'free at 30'],
  ['python', 'test_main.py', 'test_free_at_30'],
] as const)
  test(`${language}: the same button runs the test file`, async ({ page }) => {
    await page.goto(`/learn/${language}/reading/tests`)
    await run(page).click()
    await expect(output(page)).toContainText(`FAIL ${name}`, { timeout: 90_000 })
    await expect(output(page)).toContainText('PASS ')
    await output(page).getByRole('button', { name: new RegExp(`^${file.replace('.', '\\.')}:9`) }).first().click()
    await expect(visible(page).getByRole('tab', { name: file })).toHaveAttribute('aria-selected', 'true')
  })

test('a review with its own test has one run button and accepts a mark in either file', async ({ page }) => {
  await page.goto('/learn/go/reading/tests?step=2')
  await expect(visible(page).getByRole('button', { name: '보이는 테스트 실행' })).toHaveCount(0)
  await visible(page).getByRole('button', { name: '30이 넘으면 0, 아니면 5를 돌려준다.' }).click()
  await run(page).click()
  await expect(output(page)).toContainText('--- PASS: TestFee', { timeout: 90_000 })
  await visible(page).getByRole('tab', { name: 'fee_test.go' }).click()
  await visible(page).locator('button.live-number[data-line="7"]').click()
  await page.keyboard.type('정답: 30부터 무료로 하고 want도 0으로 바꿔 줘')
  await visible(page).getByRole('button', { name: '제출', exact: true }).click()
  await expect(visible(page).locator('[data-outcome]')).toBeVisible()
  const reveal = visible(page).getByRole('button', { name: '답 보기' })
  if (await reveal.count()) await reveal.click()
  const why = fold(page, '테스트가 통과했는데 왜 틀렸나요?')
  await why.locator('summary').click()
  await expect(why).toContainText('틀린 값을 기다려서')
})

test('a folded question opens and closes with the mouse and the keyboard', async ({ page }) => {
  await page.goto('/learn/go/reading/tests')
  const why = fold(page, '테스트는 왜 필요한가요?')
  const answer = why.locator('.fold-answer')
  await expect(answer).toBeHidden()
  await expect(visible(page).getByText('30은 왜 안 넣었나요?')).toHaveCount(0) // 답한 뒤에 나온다
  const ask = why.locator('summary')
  const at = (await ask.boundingBox())!.y
  await ask.click()
  await expect(answer).toBeVisible()
  expect((await ask.boundingBox())!.y).toBeCloseTo(at, 0) // 읽던 자리가 그대로다
  await expect(answer.locator('pre')).toContainText('got := Fee(30)')
  await ask.click()
  await expect(answer).toBeHidden()

  await ask.focus()
  await page.keyboard.press('Enter')
  await expect(answer).toBeVisible()
  // 답 안의 줄 링크는 그 파일을 열고 줄을 밝힌다. 거기서 Esc를 눌러도 닫히고 질문으로 돌아온다
  await answer.getByRole('button', { name: 'fee_test.go 6번 줄' }).click()
  await expect(visible(page).getByRole('tab', { name: 'fee_test.go' })).toHaveAttribute('aria-selected', 'true')
  await expect(visible(page).locator('[data-pointed]')).toContainText('Fee(40)')
  await answer.getByRole('button', { name: 'fee_test.go 6번 줄' }).focus()
  await page.keyboard.press('Escape')
  await expect(answer).toBeHidden()
  await expect(ask).toBeFocused()
  await page.keyboard.press('Space')
  await expect(answer).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(answer).toBeHidden()

  await visible(page).getByRole('button', { name: '40', exact: true }).click()
  await expect(visible(page).getByText('30은 왜 안 넣었나요?')).toBeVisible()
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
  test('a tap opens and closes a folded question inside the screen', async ({ page }) => {
    await page.goto('/learn/go/reading/tests')
    const why = fold(page, '테스트는 왜 필요한가요?')
    const ask = why.locator('summary')
    await ask.scrollIntoViewIfNeeded()
    expect((await ask.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    await ask.tap()
    await expect(why.locator('.fold-answer')).toBeVisible()
    const box = (await why.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(390) // 안의 긴 코드 블록이 답을 밀어내지 않는다
    expect(await why.locator('pre').evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    await ask.tap()
    await expect(why.locator('.fold-answer')).toBeHidden()
  })
})
