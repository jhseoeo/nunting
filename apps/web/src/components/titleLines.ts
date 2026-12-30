// 첫 화면의 큰 제목을 낱말 사이에서 나눈다. 짧으면 한 줄, 길면 두 줄이나 세 줄이고 가장 긴 줄이 가장 짧아지게 고르되, 글자가 조금 작아지더라도 조사 뒤("공부는 / 쓰기보다")에서 끊는 쪽을 먼저 고른다.
// 글자 크기는 가장 긴 줄의 폭으로 정하므로(titleWidth, Landing) 제목이 바뀌어도 첫 화면이 넘치지 않는다.
export function titleLines(title: string, count = title.length <= 12 ? 1 : title.length <= 30 ? 2 : 3): string[] {
  const words = title.trim().split(/\s+/)
  const lines = Math.min(words.length, count)
  const cost = (ls: string[]) => Math.max(...ls.map((l) => l.length)) - (/[은는면고,.]$/.test(ls[0]!) ? 2 : 0)
  const split = (from: number, left: number): string[] => {
    if (left === 1) return [words.slice(from).join(' ')]
    let best: string[] | null = null
    for (let to = from + 1; to <= words.length - (left - 1); to++) {
      const ls = [words.slice(from, to).join(' '), ...split(to, left - 1)]
      if (!best || cost(ls) < cost(best)) best = ls
    }
    return best!
  }
  return split(0, lines)
}

// 가장 긴 줄의 폭을 글자 크기의 배수(em)로 어림한다. 한글이 가장 넓고 빈칸이 가장 좁다. 실제보다 조금 넓게 잡아서 넘치지 않는다.
export const titleWidth = (lines: string[]) =>
  Math.max(...lines.map((l) => [...l].reduce((sum, c) => sum + (c === ' ' ? 0.3 : /[\x00-\x7f]/.test(c) ? 0.75 : 0.92), 0)))
