// 레슨에는 그 레슨의 문제만 나오고 복습은 오늘 복습에서만 한다. 그래서 때가 된 것은 모두 오늘 복습에 나와야 한다.
// 어느 레슨이든 그것 하나만 풀어 본 사람(앞 레슨을 건너뛴 사람)으로 확인한다. 사이트에 나가는 콘텐츠를 읽는다.
import { expect, test } from 'vitest'
import { buildContentBundle } from '@/content/build'
import { applyOutcome, outcomesFor, type SkillState } from '@/mastery/rules'
import { pickReview } from '@/mastery/schedule'
import type { AttemptResult } from '@/progress/repo'

const DAY = 86400_000
const START = Date.UTC(2026, 11, 1)

test.each(['go', 'python', 'typescript'])('%s: everything that comes due after a lesson is in the review', async (language) => {
  const content = await buildContentBundle(`../../content/${language}`, { includeCandidates: true })
  const missing: string[] = []
  for (const round of content.curriculum.units.flatMap((u) => u.rounds)) {
    for (const result of ['correct', 'wrong'] as const) {
      for (const finished of [true, false]) {
        const skills = new Map<string, SkillState>()
        const lastAttempt = new Map<string, Date>()
        const tags = (id: string, r: AttemptResult) => outcomesFor(content.problems[id]!, r)
        const solve = (id: string, r: AttemptResult, now: Date) => {
          for (const o of tags(id, r)) skills.set(`${o.kind}:${o.tagId}`, applyOutcome(skills.get(`${o.kind}:${o.tagId}`), o, id, now).next)
          lastAttempt.set(id, now)
        }
        // 함수 쓰기는 오래 걸려서 복습에 내지 않는다. 쓰기만 풀어 본 것은 세지 않는다.
        const own = [...round.practice, ...round.assessment].filter((id) => content.problems[id]!.type !== 'write')
        for (const id of own) solve(id, result, new Date(START))
        const waiting = new Set(skills.keys())
        for (let day = 1; day <= 7 && waiting.size > 0; day++) {
          const now = new Date(START + day * DAY)
          const counted = [...skills.values()].filter((s) => s.kind === 'concept' && s.count > 0).map((s) => s.tagId)
          const learned = new Set([...(finished ? round.concepts : []), ...counted])
          for (const id of pickReview({ content, skills: [...skills.values()], lastAttempt, learned, finished: new Map(), now })) {
            for (const o of tags(id, 'correct')) waiting.delete(`${o.kind}:${o.tagId}`)
            solve(id, 'correct', now)
          }
        }
        for (const tag of waiting) missing.push(`${round.id} (${result}, ${finished ? 'finished' : 'left'}): ${tag}`)
      }
    }
  }
  expect(missing).toEqual([])
})
