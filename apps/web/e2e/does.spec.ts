// "이 코드는 무엇을 하나요?" 퀴즈와 함수 호출, 반복 그림. 회차 functions: 1 카드(io 그림), 2 퀴즈(does, loop 그림).
// 이 회차는 fixture의 outline에 없다. 주소로만 열려서 레슨을 다 끝냈는지 보는 다른 테스트를 건드리지 않는다.
import { expect, test } from './fixtures'

test.use({ locale: 'ko-KR' })

test('a does quiz shows the output only after an answer', async ({ page }) => {
  await page.goto('/learn/go/reading/functions')
  const card = page.locator('[data-step="card.functions.001"]')
  await expect(card.locator('[data-figure]')).toHaveCount(0)
  await card.getByRole('button', { name: '8', exact: true }).click()
  await expect(card.getByRole('img', { name: '4가 n으로 들어가고 8이 나와요.' })).toBeVisible()
  await page.getByRole('button', { name: '다음', exact: true }).click()

  const quiz = page.locator('[data-step="quiz.functions.001"]')
  await expect(quiz.getByText('이 코드는 무엇을 하나요?')).toBeVisible()
  await expect(quiz.getByTestId('expected-output')).toHaveCount(0)
  const recorded = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('/reading/functions'))
  await quiz.getByRole('button', { name: '1부터 3까지 곱해요.' }).click()
  await expect(quiz.getByText('틀림', { exact: true })).toBeVisible()
  await expect(quiz.getByRole('button', { name: '1부터 3까지 더해요.' })).toHaveAttribute('data-result', 'answer')
  await expect(quiz.getByRole('img', { name: /sum은 1, 3, 6/ })).toBeVisible()
  await expect(quiz.getByText('6', { exact: true }).first()).toBeVisible()

  // 새로고침해도 고른 답이 남는다. 답은 뒤에서 저장되니 저장된 뒤에 새로고침한다.
  await recorded
  await page.reload()
  await expect(quiz.getByRole('button', { name: '1부터 3까지 곱해요.' })).toHaveAttribute('data-result', 'wrong')
  await page.getByRole('button', { name: '다음', exact: true }).click()
  await expect(page.locator('[data-recap-id="quiz.functions.001"] [data-recap-topic]')).toContainText('코드 읽기')
})
