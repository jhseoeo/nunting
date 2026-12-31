import { expect, test } from 'vitest'
import { buildContentBundle } from '@/content/build'
import { nextRound } from '@/content/nav'
import { lessonOrder, outline, sectionTitle } from '@/content/outline'
import type { Curriculum } from '@/content/schema'
import { continueTarget } from '@/progress/continue'

const round = (id: string) => ({ id, concepts: [], card: 'card.x.001', practice: [], assessment: [] })
const c: Curriculum = {
  units: [
    { id: 'old', title: { ko: '옛 단원' }, rounds: [round('a'), round('b')] },
    { id: 'new', title: { ko: '새 단원' }, rounds: [round('c')] },
  ],
  outline: [
    { title: { ko: '앞' }, lessons: [{ round: 'c' }, { soon: { ko: '아직' } }, { round: 'b' }] },
    { title: { ko: '뒤' }, lessons: [{ soon: { ko: '이것도' } }, { round: 'a' }, { round: 'dropped' }] },
  ],
}

test('the outline sets the order and each lesson keeps the unit it was published under', () => {
  expect(lessonOrder(c).map((l) => `${l.unitId}/${l.roundId}`)).toEqual(['new/c', 'old/b', 'old/a'])
  expect(outline(c).map((s) => s.lessons.map((l) => ('soon' in l ? l.soon.ko : l.round.id)))).toEqual([['c', '아직', 'b'], ['이것도', 'a']])
  expect(sectionTitle(c, 'a')).toEqual({ ko: '뒤' })
  // outline이 없는 언어는 단원 순서 그대로다
  expect(lessonOrder({ units: c.units }).map((l) => l.roundId)).toEqual(['a', 'b', 'c'])
  expect(sectionTitle({ units: c.units }, 'c')).toEqual({ ko: '새 단원' })
})

test('next lesson and continue follow the outline and skip what is not written yet', () => {
  expect(nextRound(c, 'new', 'c')).toEqual({ unitId: 'old', roundId: 'b' })
  expect(nextRound(c, 'old', 'a')).toBeNull()
  const at = (roundId: string, completed: boolean, done: string[]) =>
    continueTarget(c, { last: { unitId: 'old', roundId, step: 3, completed }, completed: done }, completed)
  expect(at('b', false, []).here).toEqual({ unitId: 'old', roundId: 'b' }) // 보던 레슨는 순서가 바뀌어도 그대로
  expect(at('b', true, ['old/b']).next).toEqual({ unitId: 'old', roundId: 'a' })
  expect(at('a', true, ['old/a', 'old/b']).next).toEqual({ unitId: 'new', roundId: 'c' })
  expect(at('a', true, ['old/a', 'old/b', 'new/c'])).toEqual({ here: null, next: null })
})

// 진도는 단원 id와 회차 id로 저장돼 있다. 여기 적힌 짝이 바뀌면 이미 푼 사람의 완료 표시와 주소가 사라진다.
test('Go starts with Hello, World and the lessons people already solved keep their address', async () => {
  const { curriculum } = await buildContentBundle('../../content/go', { includeCandidates: true })
  expect(outline(curriculum).flatMap((s) => s.lessons.map((l) => ('soon' in l ? l.soon.ko : `${l.unitId}/${l.round.id}`)))).toEqual([
    'start/hello-world',
    'start/variables',
    'start/functions',
    'start/if-for',
    'start/slices',
    'basics/maps',
    'start/structs',
    'start/errors',
    'start/stdlib',
    'start/read-tests',
    'start/read-file',
    'start/read-files',
    'review/slice-window',
    'review/value-copy',
    'errors/error-wrap',
    'order/defer',
    '인터페이스',
    'together/goroutines',
  ])
  expect(lessonOrder(curriculum)).toHaveLength(curriculum.units.flatMap((u) => u.rounds).length)
})
