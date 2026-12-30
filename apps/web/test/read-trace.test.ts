import { expect, test } from 'vitest'
import { OUTPUT, PRICES, READ_CODE, SPOTS, TICKS, type Tick } from '../src/components/landing/readTrace'

// 첫 화면에 붙는 값은 코드를 그대로 따라간 값이어야 한다.
test('the values on the first page follow the code', () => {
  expect(READ_CODE).toContain(`[]int{${PRICES.join(', ')}}`)
  const lines = READ_CODE.split('\n')
  for (const s of SPOTS) expect(lines[s.line - 1]).toContain(s.name)

  let total = 0
  let price: number | null = null
  let sum: number | null = null
  const at = (line: number, turn = 0, output = false): Tick => ({ at: line, turn, values: [line > 2 ? 0 : null, price, sum], output })
  const want = [at(0), at(2), at(3)]
  PRICES.forEach((p, i) => {
    price = p
    want.push(at(4, i + 1))
    total += p
    sum = total
    want.push(at(5, i + 1))
  })
  want.push(at(7, 0, true))
  expect(TICKS).toEqual(want)
  expect(OUTPUT).toBe(String(Math.trunc(total / PRICES.length))) // int끼리 나누면 소수점 아래를 버린다
})
