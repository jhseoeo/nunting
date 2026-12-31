// 첫 화면의 "이어서 하기"가 여는 레슨.
// here: 마지막으로 보던 레슨. 끝까지 보고 끝냈으면(finished) 볼 것이 없으니 null이다.
// next: 그 뒤로 아직 안 끝낸 레슨(없으면 앞에서 건너뛴 레슨). 아직 아무것도 안 열었거나 다 끝냈으면 null.
import { lessonOrder } from '../content/outline.ts'
import type { Curriculum } from '../content/schema.ts'
import type { HomeProgress } from './repo.ts'

export type LessonRef = { unitId: string; roundId: string }

export function continueTarget(c: Curriculum, { last, completed }: HomeProgress, finished: boolean): { here: LessonRef | null; next: LessonRef | null } {
  if (!last) return { here: null, next: null }
  const rounds = lessonOrder(c).map(({ unitId, roundId }) => ({ unitId, roundId }))
  const at = rounds.findIndex((r) => r.unitId === last.unitId && r.roundId === last.roundId)
  const others = at < 0 ? rounds : [...rounds.slice(at + 1), ...rounds.slice(0, at)]
  return {
    here: at >= 0 && !finished ? rounds[at]! : null,
    next: others.find((r) => !completed.includes(`${r.unitId}/${r.roundId}`)) ?? null,
  }
}
