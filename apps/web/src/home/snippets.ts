// 처음 온 사람이 언어를 고를 때 보는 코드. 셋 다 같은 일(취소하지 않은 주문의 금액 더하기)을 한다.
// test/home-snippets.test.ts가 셋을 실행해 같은 값이 나오는지 본다.
import type { LanguageId } from '../languages.ts'

export const SNIPPETS: Partial<Record<LanguageId, { file: string; code: string }>> = {
  go: {
    file: 'total.go',
    code: `func total(orders []Order) int {
	sum := 0
	for _, o := range orders {
		if !o.Canceled {
			sum += o.Price
		}
	}
	return sum
}`,
  },
  python: {
    file: 'total.py',
    code: `def total(orders: list[Order]) -> int:
    return sum(
        o.price
        for o in orders
        if not o.canceled
    )`,
  },
  typescript: {
    file: 'total.ts',
    code: `function total(orders: Order[]): number {
  return orders
    .filter((o) => !o.canceled)
    .reduce((sum, o) => sum + o.price, 0);
}`,
  },
}
