// 첫 화면의 읽기 예시: 코드와, 그 코드를 돌렸을 때 줄마다 나오는 값. 값은 test/read-trace.test.ts가 코드에서 다시 셈해 맞춰 본다.
export const READ_CODE = `func main() {
	prices := []int{4500, 3200, 5000}
	total := 0
	for _, price := range prices {
		total += price
	}
	fmt.Println(total / len(prices))
}`

export const PRICES = [4500, 3200, 5000]
export const OUTPUT = '4233'

// 값이 붙는 자리. 줄 번호와 그 줄에서 값이 매달릴 이름.
export const SPOTS = [
  { line: 3, name: 'total' },
  { line: 4, name: 'price' },
  { line: 5, name: 'total' },
] as const

// at: 지금 실행하는 줄(0이면 없음), turn: 되풀이 몇 번째, values: 그때까지 SPOTS 자리마다 붙은 값
export type Tick = { at: number; turn: number; values: (number | null)[]; output: boolean }

export const TICKS: Tick[] = [
  { at: 0, turn: 0, values: [null, null, null], output: false },
  { at: 2, turn: 0, values: [null, null, null], output: false },
  { at: 3, turn: 0, values: [0, null, null], output: false },
  { at: 4, turn: 1, values: [0, 4500, null], output: false },
  { at: 5, turn: 1, values: [0, 4500, 4500], output: false },
  { at: 4, turn: 2, values: [0, 3200, 4500], output: false },
  { at: 5, turn: 2, values: [0, 3200, 7700], output: false },
  { at: 4, turn: 3, values: [0, 5000, 7700], output: false },
  { at: 5, turn: 3, values: [0, 5000, 12700], output: false },
  { at: 7, turn: 0, values: [0, 5000, 12700], output: true },
]
