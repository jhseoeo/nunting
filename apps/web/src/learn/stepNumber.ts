// 회차의 단계 번호(1부터)와 화면 자리(0부터). 저장한 진도와 주소의 ?step=이 단계 번호를 쓴다.
// 설명 카드는 몇 장이든 한 단계(1)다. 카드를 나누거나 합쳐도 진행하던 사람의 자리가 밀리지 않게 하려는 것이다.
// cards: 맨 앞에 이어지는 카드 수. 카드가 없는 복습 화면은 1로 둔다.

export function stepNumber(index: number, cards: number): number {
  return index < cards ? 1 : index - cards + 2
}

// card: 몇 번째 카드인지(1부터). 1단계에서만 쓰고, 범위 밖이면 첫 카드다.
// 주소의 ?step=과 ?card=가 가리키는 자리. 범위 밖이면 처음이다. total: 끝 화면과 선택 문제까지 셀 때의 마지막 자리.
export function urlIndex(step: string | null, card: string | null, cards: number, total: number): number {
  const n = Number(step)
  if (!Number.isInteger(n) || n < 1 || n > stepNumber(total, cards)) return 0
  return stepIndex(n, cards, Number(card ?? 1))
}

export function stepIndex(step: number, cards: number, card = 1): number {
  if (step !== 1) return step + cards - 2
  return Number.isInteger(card) && card >= 1 && card <= cards ? card - 1 : 0
}
