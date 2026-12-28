import { lessonOrder } from './outline.ts'
import type { Curriculum } from './schema.ts'

// 목록 순서로 다음 회차, 마지막이거나 모르는 회차면 null. 아직 없는 레슨은 건너뛴다.
export function nextRound(c: Curriculum, unitId: string, roundId: string): { unitId: string; roundId: string } | null {
  const all = lessonOrder(c)
  const at = all.findIndex((r) => r.unitId === unitId && r.roundId === roundId)
  const next = at < 0 ? undefined : all[at + 1]
  return next ? { unitId: next.unitId, roundId: next.roundId } : null
}
