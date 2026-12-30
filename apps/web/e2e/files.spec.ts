// 파일이 여럿인 코드: 탭으로 오가며 고치고 함께 돌린다. Chromium, WebKit, Firefox에서 돈다.
// 회차 files: 1 카드(cart.go, fee.go, main.go), 2 리뷰(fee.go의 4번 줄이 어긋났고 report.go가 길다). fixture의 outline에는 없다(does.spec.ts와 같다).
import { expect, test, type Page } from './fixtures'

test.use({ locale: 'ko-KR' })

const CARD = '/learn/go/reading/files'
const REVIEW = '/learn/go/reading/files?step=2'
const visible = (page: Page) => page.locator('[data-step]:visible')
const tab = (page: Page, file: string) => visible(page).getByRole('tab', { name: file })
const editor = (page: Page) => visible(page).locator('.cm-content')
const row = (page: Page, n: number) => editor(page).locator('.cm-line').nth(n - 1)
const output = (page: Page) => visible(page).getByTestId('run-text')
const number = (page: Page, n: number) => visible(page).locator(`button.live-number[data-line="${n}"]`)

async function open(page: Page, url: string) {
  await page.goto(url)
  await expect(editor(page)).toBeVisible()
}
async function openTab(page: Page, file: string) {
  await tab(page, file).click()
  await expect(tab(page, file)).toHaveAttribute('aria-selected', 'true')
  await expect(visible(page).getByRole('tabpanel', { name: file })).toBeVisible()
  await expect(visible(page).getByRole('textbox', { name: `${file} 코드 편집기` })).toBeVisible()
}
async function typeAtEnd(page: Page, n: number, text: string) {
  await row(page, n).click()
  await page.keyboard.press('End')
  await page.keyboard.type(text)
}
async function unlock(page: Page) {
  await visible(page).getByRole('button', { name: '100이 넘으면 0, 아니면 5를 돌려준다.' }).click()
}

test('edits and undo stay with each file, and a run takes every file', async ({ page }) => {
  await open(page, CARD)
  await expect(tab(page, 'cart.go')).toHaveAttribute('aria-selected', 'true')
  await openTab(page, 'fee.go')
  await typeAtEnd(page, 4, '0') // sum + 50
  await openTab(page, 'main.go')
  await row(page, 6).click()
  await page.keyboard.press('Home')
  await page.keyboard.type('fmt.Println("hi")')
  await page.keyboard.press('Enter')
  await expect(tab(page, 'fee.go')).toContainText('고침')
  await expect(tab(page, 'main.go')).toContainText('고침')
  await expect(tab(page, 'cart.go')).not.toContainText('고침')
  await page.keyboard.press('ControlOrMeta+Enter')
  await expect(output(page)).toHaveText('hi\n57\n', { timeout: 90_000 })

  // 돌아오면 고친 글과 커서가 그대로고, 되돌리기는 이 파일만 되돌린다
  await openTab(page, 'fee.go')
  await expect(row(page, 4)).toHaveText('\treturn sum + 50')
  await editor(page).focus()
  await page.keyboard.type('0')
  await expect(row(page, 4)).toHaveText('\treturn sum + 500')
  for (let i = 0; i < 4; i++) await page.keyboard.press('ControlOrMeta+z')
  await expect(row(page, 4)).toHaveText('\treturn sum + 5')
  await expect(tab(page, 'fee.go')).not.toContainText('고침')
  await openTab(page, 'main.go')
  await expect(row(page, 6)).toHaveText('\tfmt.Println("hi")')

  // 모두 처음 코드로: 닫힌 파일도 되돌아가고, 그것도 되돌릴 수 있다
  await openTab(page, 'fee.go')
  await typeAtEnd(page, 4, '1')
  await openTab(page, 'cart.go')
  await visible(page).getByRole('button', { name: '모두 처음 코드로' }).click()
  await expect(visible(page).getByRole('tablist')).not.toContainText('고침')
  await openTab(page, 'fee.go')
  await expect(row(page, 4)).toHaveText('\treturn sum + 5')
  await editor(page).focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(row(page, 4)).toHaveText('\treturn sum + 51')
})

test('an error says which file, and pressing it goes to that line', async ({ page, browserName }) => {
  await open(page, CARD)
  await openTab(page, 'fee.go')
  await typeAtEnd(page, 4, ' + bonus')
  await openTab(page, 'main.go')
  await visible(page).getByRole('button', { name: '실행', exact: true }).click()
  const place = visible(page).getByRole('button', { name: 'fee.go:4', exact: true })
  await expect(place).toBeVisible({ timeout: 90_000 })
  await place.click()
  await expect(tab(page, 'fee.go')).toHaveAttribute('aria-selected', 'true')
  await expect(row(page, 4)).toHaveAttribute('data-pointed', '')
  await expect(editor(page)).toBeFocused()
  await page.keyboard.press('End')
  for (let i = 0; i < ' + bonus'.length; i++) await page.keyboard.press('Backspace')
  await expect(row(page, 4)).toHaveText('\treturn sum + 5')
  await expect(visible(page).locator('.cm-line[data-pointed]')).toHaveCount(0)
  await page.keyboard.press('ControlOrMeta+Enter')
  await expect(output(page)).toHaveText('12\n', { timeout: 90_000 })
  expect(browserName).toBeTruthy()
})

test('a line named in the text opens its file, and values hang only in theirs', async ({ page }) => {
  await open(page, CARD)
  await visible(page).getByRole('button', { name: '12', exact: true }).click()
  await expect(output(page)).toHaveText('12\n', { timeout: 90_000 })
  await expect(visible(page).locator('[data-values]')).toHaveCount(0)
  const link = visible(page).getByRole('button', { name: 'fee.go 4번 줄' })
  await link.hover() // 지나가기만 하면 읽던 파일이 그대로다
  await expect(tab(page, 'cart.go')).toHaveAttribute('aria-selected', 'true')
  await link.click()
  await expect(tab(page, 'fee.go')).toHaveAttribute('aria-selected', 'true')
  await expect(row(page, 4)).toHaveAttribute('data-pointed', '')
  await expect(visible(page).locator('[data-values]')).toContainText('12')
  await openTab(page, 'main.go')
  await expect(visible(page).locator('[data-values]')).toHaveCount(0)
})

test('tabs and line numbers can be used from the keyboard', async ({ page }) => {
  await open(page, REVIEW)
  await unlock(page)
  await tab(page, 'fee.go').focus()
  await page.keyboard.press('ArrowRight')
  await expect(tab(page, 'main.go')).toBeFocused()
  await expect(tab(page, 'fee.go')).toHaveAttribute('aria-selected', 'true') // 지나가기만 하면 열리지 않는다
  await page.keyboard.press('Enter')
  await expect(tab(page, 'main.go')).toHaveAttribute('aria-selected', 'true')
  await number(page, 1).focus()
  await page.keyboard.press('ArrowDown')
  await expect(number(page, 2)).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(tab(page, 'fee.go')).toHaveAttribute('aria-selected', 'true')
  await expect(number(page, 1)).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(visible(page).getByRole('textbox', { name: 'fee.go 2번 줄 지시' })).toBeFocused()
})

test('instructions stay with their file, from the first mark to the answer', async ({ page }) => {
  await open(page, REVIEW)
  await unlock(page)
  await openTab(page, 'main.go')
  await number(page, 6).click()
  await openTab(page, 'fee.go')
  await expect(visible(page).locator('textarea')).toHaveCount(0)
  await number(page, 4).click()
  await visible(page).getByLabel('fee.go 4번 줄 지시').fill('[ok] 딱 100일 때도 무료로 해 줘')
  await expect(tab(page, 'main.go')).toContainText('표시 1')

  // 빈 지시가 다른 파일에 있으면 그 파일을 열어 준다
  await openTab(page, 'report.go')
  await visible(page).getByRole('button', { name: '제출', exact: true }).click()
  const empty = visible(page).getByLabel('main.go 6번 줄 지시')
  await expect(empty).toBeFocused()
  await visible(page).getByRole('button', { name: '지우기' }).click()

  // 오른쪽 목록에서 그 파일의 그 줄로 간다. 쓰던 지시가 남아 있다
  await openTab(page, 'report.go')
  await visible(page).locator('[data-marks]').getByRole('button', { name: 'fee.go:4' }).click()
  await expect(visible(page).getByLabel('fee.go 4번 줄 지시')).toHaveValue('[ok] 딱 100일 때도 무료로 해 줘')

  // 고친 파일이 테스트에도 들어간다
  await openTab(page, 'fee.go')
  await row(page, 7).click()
  await page.keyboard.press('End')
  await page.keyboard.type('0')
  await openTab(page, 'main.go')
  await visible(page).getByRole('button', { name: '테스트 실행' }).click()
  await expect(visible(page)).toContainText('fee(30) = 50, want 5', { timeout: 90_000 })

  await visible(page).getByRole('button', { name: '제출', exact: true }).click()
  await expect(visible(page).locator('[data-outcome]')).toContainText('딱 100일 때 배송비')
  await expect(tab(page, 'fee.go')).toContainText('맞음')
  await visible(page).getByRole('button', { name: 'main.go 6번 줄' }).click()
  await expect(tab(page, 'main.go')).toHaveAttribute('aria-selected', 'true')
  await expect(visible(page).locator('[data-row="6"]')).toHaveAttribute('data-pointed', '')
})

for (const [name, viewport] of [['wide', { width: 1280, height: 900 }], ['narrow', { width: 390, height: 844 }]] as const) {
  test(`tabs stay in sight and each file keeps its place, ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await open(page, REVIEW)
    await openTab(page, 'report.go')
    await row(page, 5).scrollIntoViewIfNeeded()
    const scroll = (by: number) => page.evaluate((by) => {
      const column = document.querySelector('[data-step]:not([hidden]) [data-code-column]')!
      ;(getComputedStyle(column).overflowY === 'auto' ? column : document.scrollingElement!).scrollBy(0, by)
    }, by)
    const top = () => page.evaluate(() => document.querySelector('[data-step]:not([hidden]) .cm-editor')!.getBoundingClientRect().top - document.querySelector('[data-step]:not([hidden]) [role=tablist]')!.getBoundingClientRect().bottom)
    await scroll(1000)
    await expect(tab(page, 'report.go')).toBeInViewport()
    const read = await top()
    expect(read).toBeLessThan(-200)
    // 처음 여는 파일은 첫 줄부터다
    await openTab(page, 'fee.go')
    await expect(row(page, 1)).toBeInViewport()
    expect(await top()).toBeGreaterThan(-2)
    // 돌아오면 읽던 자리다
    await openTab(page, 'report.go')
    await expect.poll(top).toBeLessThan(read + 40)
    await expect.poll(top).toBeGreaterThan(read - 40)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  })
}
