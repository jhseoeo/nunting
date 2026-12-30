// 글자를 칠 수 있는 칸: 커서가 눈에 보이고, 여느 편집기처럼 고칠 수 있다. Chromium, WebKit, Firefox에서 돈다.
import { expect, test, type Page } from './fixtures'
import { line as number, unlock } from './review-helpers'
import type { Locator } from '@playwright/test'

test.use({ locale: 'ko-KR' })

const CARD = '/learn/go/reading/functions' // 5: func double(n int) int {   6: return n * 2   7: }   밑에 값이 매달린다
const visible = (page: Page) => page.locator('[data-step]:visible')
const editor = (page: Page) => visible(page).locator('.cm-content')
const row = (page: Page, n: number) => editor(page).locator('.cm-line').nth(n - 1)
const cursor = (page: Page) => visible(page).locator('.cm-cursor-primary')
const text = (page: Page) => editor(page).evaluate((e) => [...e.querySelectorAll('.cm-line')].map((l) => l.textContent).join('\n'))

async function open(page: Page, url: string) {
  await page.goto(url)
  await expect(editor(page)).toBeVisible()
}

// 줄 안의 글자 하나가 놓인 자리
async function charBox(page: Page, n: number, at: number) {
  return row(page, n).evaluate((el, at) => {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      const length = node.textContent!.length
      if (at < length) {
        const range = document.createRange()
        range.setStart(node, at)
        range.setEnd(node, at + 1)
        const { x, y, width, height } = range.getBoundingClientRect()
        return { x, y, width, height }
      }
      at -= length
    }
    throw new Error('no such character')
  }, at)
}
// 그 글자 바로 앞을 누른다
async function clickBefore(page: Page, n: number, at: number) {
  await row(page, n).scrollIntoViewIfNeeded()
  const b = await charBox(page, n, at)
  await page.mouse.click(b.x + 1, b.y + b.height / 2)
}

type Rgb = [number, number, number]
const light = (c: Rgb) => c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i]!, 0)
const contrast = (a: Rgb, b: Rgb) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05)

// 커서가 화면에 찍힌다: 스타일만 보지 않고, 찍은 화면에 바탕과 다른 색의 세로줄이 있는지 센다.
async function expectCursor(page: Page) {
  const c = cursor(page)
  await expect(c).toBeVisible()
  await expect(c).toBeInViewport()
  const { color, background, blink, x, y, height } = await c.evaluate((el) => {
    let n: Element | null = el.closest('.cm-editor')
    while (n && getComputedStyle(n).backgroundColor === 'rgba(0, 0, 0, 0)') n = n.parentElement
    const r = el.getBoundingClientRect()
    return { color: getComputedStyle(el).borderLeftColor, background: getComputedStyle(n!).backgroundColor, blink: getComputedStyle(el.closest('.cm-cursorLayer')!).animationName, x: r.x, y: r.y, height: r.height }
  })
  const rgb = (s: string) => s.match(/[\d.]+/g)!.slice(0, 3).map(Number) as Rgb
  expect(contrast(rgb(color), rgb(background))).toBeGreaterThan(4.5)
  expect(blink).toMatch(/^cm-blink/)
  // animations: 'disabled'는 깜빡임을 켜진 때로 멈춘다.
  const png = await page.screenshot({ clip: { x: Math.floor(x) - 3, y: Math.floor(y), width: 9, height: Math.ceil(height) }, animations: 'disabled', scale: 'css' })
  const drawn = await page.evaluate(
    async ([src, want]) => {
      const img = new Image()
      img.src = src as string
      await img.decode()
      const canvas = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height })
      const g = canvas.getContext('2d')!
      g.drawImage(img, 0, 0)
      const d = g.getImageData(0, 0, img.width, img.height).data
      let rows = 0
      for (let y = 0; y < img.height; y++) {
        for (let x = 0; x < img.width; x++) {
          const i = (y * img.width + x) * 4
          if ((want as number[]).every((v, k) => Math.abs(v - d[i + k]!) < 60)) {
            rows++
            break
          }
        }
      }
      return rows / img.height
    },
    [`data:image/png;base64,${png.toString('base64')}`, rgb(color)] as const,
  )
  expect(drawn).toBeGreaterThan(0.7)
}

// 한국어 지시를 쓰는 칸은 브라우저의 textarea라 커서 요소가 없다. 커서 색이 바탕과 다른지 본다.
async function expectCaret(box: Locator) {
  await expect(box).toBeFocused()
  const [caret, background] = await box.evaluate((el) => [getComputedStyle(el).caretColor, getComputedStyle(el).backgroundColor])
  const rgb = (s: string) => s.match(/[\d.]+/g)!.map(Number)
  expect(rgb(caret!)[3] ?? 1).toBe(1)
  expect(contrast(rgb(caret!) as Rgb, rgb(background!) as Rgb)).toBeGreaterThan(4.5)
}

for (const [name, viewport] of [['wide', { width: 1280, height: 900 }], ['narrow', { width: 390, height: 844 }]] as const) {
  test(`the cursor is drawn in every box you can type in, ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await open(page, CARD)
    await clickBefore(page, 6, 3)
    await expectCursor(page)
    await open(page, '/learn/go/basics/maps?step=2')
    await clickBefore(page, 9, 4)
    await expectCursor(page)
    await open(page, '/learn/go/basics/maps?step=3')
    await clickBefore(page, 1, 3)
    await expectCursor(page)

    await open(page, '/learn/go/basics/maps?step=4')
    await clickBefore(page, 18, 5)
    await expectCursor(page)
    await unlock(page)
    await number(page, 18).click()
    const box = visible(page).getByRole('textbox', { name: '18번 줄 지시', exact: true })
    await box.click()
    await expectCaret(box) // 편집기 안에 끼워진 칸
    await expect(cursor(page)).toBeHidden()

    await page.goto('/learn/go/basics/maps?step=5')
    const condition = visible(page).locator('textarea').first()
    await condition.click()
    await expectCaret(condition)
  })
}

test('the first click lands where you clicked, and arrows move from there', async ({ page }) => {
  await open(page, CARD)
  await clickBefore(page, 6, 8) // return n 의 n 앞
  await page.keyboard.type('A')
  await expect(row(page, 6)).toHaveText('\treturn An * 2')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.type('B')
  await expect(row(page, 6)).toHaveText('\treturn AnB * 2')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('End')
  await page.keyboard.type('C')
  await expect(row(page, 5)).toHaveText('func double(n int) int {C')
  // 글 오른쪽 빈 곳을 누르면 그 줄 끝이다
  const right = (await row(page, 9).boundingBox())!
  await page.mouse.click(right.x + right.width - 20, right.y + right.height / 2)
  await page.keyboard.type('D')
  await expect(row(page, 9)).toHaveText('func main() {D')
  await expectCursor(page)
})

test('selecting with the mouse shows what is selected, also on a marked line', async ({ page }) => {
  await open(page, CARD)
  const selected = visible(page).locator('.cm-selectionBackground')
  const word = await charBox(page, 5, 7)
  await page.mouse.dblclick(word.x, word.y + word.height / 2)
  await expect(selected).toHaveCount(1)
  await page.keyboard.type('twice')
  await expect(row(page, 5)).toHaveText('func twice(n int) int {')

  const from = await charBox(page, 5, 5)
  const to = await charBox(page, 6, 7)
  await page.mouse.move(from.x + 1, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + 1, to.y + to.height / 2, { steps: 5 })
  await page.mouse.up()
  await expect(selected.first()).toBeVisible()
  await page.keyboard.press('Backspace')
  await expect(row(page, 5)).toHaveText('func  n * 2')

  // 표시한 줄에는 바탕이 칠해져 있다. 선택한 자리가 그 위에 그려진다
  await open(page, '/learn/go/basics/maps?step=4')
  await unlock(page)
  await number(page, 18).click()
  const marked = await charBox(page, 18, 3)
  await page.mouse.dblclick(marked.x, marked.y + marked.height / 2)
  await expect(selected).toHaveCount(1)
  const [layer, line] = await selected.evaluate((el) => [Number(getComputedStyle(el.parentElement!).zIndex), getComputedStyle(document.querySelector('.code-line[data-state="selected"]')!).zIndex])
  expect(layer).toBeGreaterThan(Number(line) || 0)
})

test('Tab indents, undo and redo work, and Esc then Tab leaves the editor', async ({ page, browserName }) => {
  await open(page, CARD)
  const original = await text(page)
  await clickBefore(page, 6, 8)
  await page.keyboard.press('Tab')
  await expect(row(page, 6)).toHaveText('\t\treturn n * 2')
  await page.keyboard.press('Shift+Tab')
  await expect(row(page, 6)).toHaveText('\treturn n * 2')
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await page.keyboard.type('x')
  await expect(row(page, 7)).toHaveText('\tx') // 새 줄도 Go의 탭으로 들여 쓴다
  await expectCursor(page)
  for (let i = 0; i < 5; i++) await page.keyboard.press('ControlOrMeta+z')
  expect(await text(page)).toBe(original)
  for (let i = 0; i < 5; i++) await page.keyboard.press('ControlOrMeta+Shift+z')
  await expect(row(page, 7)).toHaveText('\tx')

  await page.keyboard.press('Escape')
  await page.keyboard.press('Tab')
  await expect(editor(page)).not.toBeFocused()
  if (browserName !== 'webkit') await expect(visible(page).getByRole('button', { name: '처음 코드로' })).toBeFocused() // Safari는 처음 설정으로는 Tab으로 버튼에 가지 않는다
  await expect(row(page, 7)).toHaveText('\tx')
})

test('copy and paste', async ({ page }) => {
  await open(page, CARD)
  await clickBefore(page, 6, 1)
  await page.keyboard.press('Shift+End')
  await page.keyboard.press('ControlOrMeta+c')
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await page.keyboard.press('ControlOrMeta+v')
  await expect(row(page, 7)).toHaveText('\treturn n * 2')
})

test('right after a run you can click a value, type, and still see the cursor', async ({ page }) => {
  await open(page, CARD)
  await clickBefore(page, 6, 8)
  await page.keyboard.press('ControlOrMeta+Enter')
  const value = visible(page).locator('[data-values]')
  await expect(value).toBeVisible({ timeout: 90_000 })
  await expect(editor(page)).toBeFocused()
  await expectCursor(page)
  // 값은 보여 주기만 한다. 방향키는 지나가고, 값을 눌러도 커서가 사라지지 않는다
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowUp')
  await expectCursor(page)
  await value.locator('b').click()
  await expect(editor(page)).toBeFocused()
  await expectCursor(page)
  await clickBefore(page, 6, 8)
  await page.keyboard.press('End')
  await page.keyboard.type('0')
  await expect(row(page, 6)).toHaveText('\treturn n * 20')
  await expect(value).toHaveCount(0)
  await expectCursor(page)
  await page.keyboard.type('1')
  await expect(row(page, 6)).toHaveText('\treturn n * 201')
  // 처음 코드로 되돌리고 다시 눌러도 그대로다
  await visible(page).getByRole('button', { name: '처음 코드로' }).click()
  await expect(value).toBeVisible()
  await clickBefore(page, 10, 1)
  await expectCursor(page)
})

test('Hangul being composed stays whole, also when the values go away under it', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium can be asked to compose')
  await open(page, CARD)
  await visible(page).getByRole('button', { name: '실행', exact: true }).click()
  await expect(visible(page).locator('[data-values]')).toBeVisible({ timeout: 90_000 })
  await clickBefore(page, 6, 1)
  await page.keyboard.press('End')
  await page.keyboard.type(' // ')
  await page.keyboard.press('ControlOrMeta+z')
  await expect(visible(page).locator('[data-values]')).toBeVisible()
  const cdp = await page.context().newCDPSession(page)
  const compose = (t: string) => cdp.send('Input.imeSetComposition', { text: t, selectionStart: t.length, selectionEnd: t.length })
  for (const t of ['ㅎ', '하', '한']) {
    await compose(t)
    await expect(row(page, 6)).toHaveText(`\treturn n * 2${t}`)
  }
  await expect(visible(page).locator('[data-values]')).toHaveCount(0)
  await expectCursor(page)
  await cdp.send('Input.insertText', { text: '한' })
  for (const t of ['ㄱ', '그', '글']) await compose(t)
  await cdp.send('Input.insertText', { text: '글' })
  await expect(row(page, 6)).toHaveText('\treturn n * 2한글')
  await expectCursor(page)
})

test('editing a line that has something under it leaves the next line alone', async ({ page }) => {
  await open(page, '/learn/go/basics/maps?step=4')
  await unlock(page)
  await number(page, 18).click()
  await visible(page).getByRole('textbox', { name: '18번 줄 지시', exact: true }).fill('짧은 지시')
  const before = (await text(page)).split('\n')
  await clickBefore(page, 18, 2)
  await page.keyboard.type('x')
  await page.keyboard.press('End')
  await page.keyboard.type('y')
  await page.keyboard.press('Backspace')
  await page.keyboard.press('Enter')
  await page.keyboard.type('z')
  const after = (await text(page)).split('\n')
  expect(after).toEqual([...before.slice(0, 17), before[17]!.replace('\t\t', '\t\tx'), '\t\tz', ...before.slice(18)])
  await expect(visible(page).locator('textarea')).toHaveValue('짧은 지시')
})
