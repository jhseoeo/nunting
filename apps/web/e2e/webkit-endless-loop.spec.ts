// WebKit(Safari의 엔진)에서만 돈다. 끝나지 않는 코드를 밖에서 끊지 못하는 엔진이라 프로그램이 스스로 멈춰야 한다
// (packages/runner/src/stop-checks.ts). 그러지 않으면 화면은 멀쩡해 보여도 탭을 닫을 때까지 코어 하나가 계속 돈다.
// 5초를 재는 페이지의 타이머를 없애서, 멈췄다는 말이 프로그램 안에서 온 것인지 본다.
import { expect, test } from './fixtures'

test.use({ locale: 'ko-KR' })

const LESSONS = [
  {
    language: 'Go',
    url: '/learn/go/basics/maps?step=3',
    id: 'write.maps.001',
    endless: 'package main\n\nfunc main() {\n\tfor {\n\t\tfunc() {\n\t\t\tdefer func() { recover() }()\n\t\t\tfor {\n\t\t\t}\n\t\t}()\n\t}\n}\n',
    fine: 'package main\n\nimport "fmt"\n\nfunc main() {\n\tfmt.Println("again")\n}\n',
  },
  {
    language: 'Python',
    url: '/learn/python/empty/falsy-values?step=7',
    id: 'write.falsy-values.001',
    endless: 'while True:\n    try:\n        while True:\n            pass\n    except BaseException:\n        pass\n',
    fine: 'print("again")\n',
  },
]

for (const { language, url, id, endless, fine } of LESSONS) {
  test(`endless ${language} stops by itself and the next run works`, async ({ page }) => {
    await page.addInitScript(() => {
      const original = window.setTimeout
      window.setTimeout = ((f: TimerHandler, ms?: number, ...args: unknown[]) => (ms === 5000 ? 0 : original(f, ms, ...args))) as typeof window.setTimeout
    })
    await page.goto(url)
    const step = page.locator(`[data-step="${id}"]`)
    const run = async (code: string) => {
      await step.locator('.cm-content').click()
      await page.keyboard.press('ControlOrMeta+a')
      await page.keyboard.insertText(code)
      await step.getByRole('button', { name: '실행', exact: true }).click()
    }
    const stopped = step.getByText('5초 안에 끝나지 않아 멈췄어요')
    await run(endless)
    await expect(stopped).toBeVisible({ timeout: 40_000 })
    await run(fine)
    await expect(step.getByTestId('stdout')).toHaveText('again\n')
    await expect(stopped).toBeHidden()
  })
}
