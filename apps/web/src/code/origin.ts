// 고친 코드의 줄이 처음 코드의 몇 번째 줄이었는지 (1부터, 새로 생긴 줄은 null). 지시는 처음 코드의 줄에 달리므로,
// 위에 줄이 생기거나 없어져도 지시가 붙은 줄을 따라가게 한다.
import { diffLines } from './diff.ts'

export type Origin = (number | null)[]

export const sameLines = (count: number): Origin => Array.from({ length: count }, (_, i) => i + 1)

// 코드가 before에서 after로 바뀌었을 때의 origin. 안 바뀐 줄은 그대로 따라가고, 바뀐 줄은 없어진 줄과 새 줄을 순서대로 짝짓는다.
// first: 처음 코드. 한 줄을 둘로 나누면 처음 글이 남은 쪽이 그 줄이다.
export function carryLines(origin: Origin, before: string[], after: string[], first: string[] = []): Origin {
  let top = 0
  while (top < before.length && top < after.length && before[top] === after[top]) top++
  let bottom = 0
  while (bottom < before.length - top && bottom < after.length - top && before.at(-1 - bottom) === after.at(-1 - bottom)) bottom++
  const old = before.slice(top, before.length - bottom)
  const now = after.slice(top, after.length - bottom)
  const { added, removed } = diffLines(old, now)
  const from: (number | null)[] = now.map(() => null) // 새 줄 → 옛 줄 (0부터)
  const gone = new Set(removed.map((r) => r.line))
  const kept = old.flatMap((_, i) => (gone.has(i + 1) ? [] : [i]))
  const isNew = new Set(added)
  now.forEach((_, j) => {
    if (!isNew.has(j + 1)) from[j] = kept.shift()!
  })
  // 같은 자리에서 없어지고 생긴 줄은 고친 줄이다. 빈 줄은 엔터로 생긴 것이라 짝짓지 않는다.
  const taken = new Set<number>()
  now.forEach((text, j) => {
    if (from[j] !== null || text.trim() === '') return
    const above = Math.max(-1, ...from.slice(0, j).map((x) => x ?? -1))
    const below = from.slice(j).find((x) => x !== null) ?? old.length
    const i = removed.map((r) => r.line - 1).find((i) => i > above && i < below && !taken.has(i) && first[(origin[top + i] ?? 0) - 1]?.trim() === text.trim())
    if (i === undefined) return
    from[j] = i
    taken.add(i)
  })
  let prev = -1 // 바로 위 줄이 짝지은 옛 줄
  for (let j = 0; j < now.length; j++) {
    if (from[j] === null && now[j]!.trim() !== '') {
      const next = from.slice(j).find((x) => x !== null) ?? old.length
      const free = removed.map((r) => r.line - 1).find((i) => i > prev && i < next && old[i]!.trim() !== '')
      if (free !== undefined) from[j] = free
    }
    prev = from[j] ?? prev
  }
  return [...origin.slice(0, top), ...from.map((i) => (i === null ? null : origin[top + i]!)), ...origin.slice(origin.length - bottom)]
}
