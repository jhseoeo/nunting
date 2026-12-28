// 단원 목록에 보일 순서. curriculum의 outline이 있으면 그것을, 없으면 단원과 회차를 적힌 순서대로 쓴다.
// 진도와 주소는 단원 id와 회차 id로 저장돼 있어서, 순서를 바꿀 때 회차를 다른 단원으로 옮기지 않고 outline만 고친다.
import type { Curriculum, Round, Text } from './schema.ts'

// soon: 아직 없는 레슨. 이름만 있고 열 수 없다.
export type OutlineLesson = { unitId: string; round: Round } | { soon: Text }
export type OutlineSection = { title: Text; lessons: OutlineLesson[] }

export function outline(c: Curriculum): OutlineSection[] {
  const rounds = c.units.flatMap((u) => u.rounds.map((round) => ({ unitId: u.id, round })))
  if (!c.outline) return c.units.map((u) => ({ title: u.title, lessons: rounds.filter((r) => r.unitId === u.id) }))
  // 번들을 만들 때 빠진 회차(승인 전)는 순서에서도 뺀다.
  return c.outline
    .map((s) => ({ title: s.title, lessons: s.lessons.flatMap((l): OutlineLesson[] => ('soon' in l ? [l] : rounds.filter((r) => r.round.id === l.round))) }))
    .filter((s) => s.lessons.length > 0)
}

// 열 수 있는 레슨만 순서대로.
export function lessonOrder(c: Curriculum): { unitId: string; roundId: string; round: Round }[] {
  return outline(c).flatMap((s) => s.lessons.flatMap((l) => ('round' in l ? [{ unitId: l.unitId, roundId: l.round.id, round: l.round }] : [])))
}

export function sectionTitle(c: Curriculum, roundId: string): Text | undefined {
  return outline(c).find((s) => s.lessons.some((l) => 'round' in l && l.round.id === roundId))?.title
}
