// 고칠 것 없는 리뷰가 든 레슨. 회차 judge: 1 카드, 2 고칠 것 없는 리뷰, 3 고칠 곳이 하나인 리뷰. 둘 다 몇 곳인지 숨긴다.
// 이 회차도 fixture의 outline에 없다(does.spec.ts와 같다).
import { expect, test } from './fixtures'

test.use({ locale: 'ko-KR' })

const CLEAN = 'review.functions.001'
const ONE = 'review.functions.002'

test('a lesson with nothing to fix hides every count until an answer', async ({ page }) => {
  await page.goto('/learn/go/reading/judge?step=2')
  const clean = page.locator(`[data-step="${CLEAN}"]`)
  const one = page.locator(`[data-step="${ONE}"]`)
  for (const s of [clean, one]) await expect(s.locator('[data-counts]')).toHaveAttribute('data-counts', 'hidden')
  await expect(page.getByText(/어긋난 곳 1개/)).toHaveCount(0)

  await clean.getByRole('button', { name: '수의 절반을 돌려준다.' }).click()
  await clean.getByRole('button', { name: '고칠 것 없음' }).click()
  await expect(clean.locator('[data-clean]')).toContainText('맞아요. 고칠 것이 없는 코드예요.')
  await expect(clean).toContainText('버리라고 했으니 맞다.')

  // 새로고침해도 답이 열린 채로 남는다
  await page.reload()
  await expect(clean.locator('[data-clean]')).toContainText('맞아요. 고칠 것이 없는 코드예요.')
  await page.getByRole('button', { name: '다음', exact: true }).click()

  await one.getByRole('button', { name: '100이 넘으면 0, 아니면 5를 돌려준다.' }).click()
  await one.getByRole('button', { name: '고칠 것 없음' }).click()
  await expect(one).toContainText('이 코드에는 고칠 곳이 있어요.')
  await one.locator('[data-line="6"]').first().click()
  await one.getByLabel('6번 줄 지시').fill('[ok] 딱 100일 때도 무료로 해 줘')
  await one.getByRole('button', { name: '다시 제출' }).click()
  await expect(one).toContainText('딱 100일 때 배송비')
  await page.getByRole('button', { name: '다음', exact: true }).click()

  await expect(page.locator(`[data-recap-id="${CLEAN}"]`)).toContainText('맞음')
  await expect(page.locator(`[data-recap-id="${ONE}"]`)).toContainText('다시 써서 맞음')
})

test('a mark on sound code opens the notes and the lesson goes on', async ({ page }) => {
  await page.goto('/learn/go/reading/judge?step=2')
  const clean = page.locator(`[data-step="${CLEAN}"]`)
  await clean.getByRole('button', { name: '수의 절반을 돌려준다.' }).click()
  await clean.locator('[data-line="6"]').first().click()
  await clean.getByLabel('6번 줄 지시').fill('[ok] float64로 바꿔 줘')
  await clean.getByRole('button', { name: '제출', exact: true }).click()
  await expect(clean.locator('[data-clean]')).toContainText('이 코드는 요청대로 돌아가요.')
  await expect(clean.getByRole('button', { name: '다시 제출' })).toHaveCount(0)

  // 해설의 줄 번호를 누르면 코드에서 그 줄이 밝아진다
  await clean.getByRole('button', { name: 'main.go:6', exact: true }).click()
  await expect(clean.locator('[data-row="6"]')).toHaveAttribute('data-pointed', '')
  await expect(clean.locator('[data-row="6"]')).toBeInViewport()
})

test('on a phone the request comes before the code, the question after it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/learn/go/reading/judge?step=2')
  const clean = page.locator(`[data-step="${CLEAN}"]`)
  const y = async (text: string) => (await clean.getByText(text).first().boundingBox())!.y
  const code = (await clean.getByTestId('code-view').first().boundingBox())!.y
  expect(await y('수의 절반을 구해 줘.')).toBeLessThan(code)
  expect(await y('수를 두 배로 만든다.')).toBeGreaterThan(code)
})
