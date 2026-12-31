import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { placeQueue, type PlaceBody, type Sent } from '@/progress/placeQueue'
import { stepNumber, urlIndex } from '@/learn/stepNumber'

const maps = { language: 'go' as const, unitId: 'basics', roundId: 'maps' }
const slices = { ...maps, roundId: 'slices' }
let sent: PlaceBody[]
let answers: ((s: Sent) => void)[]
const queue = () =>
  placeQueue((b) => {
    sent.push(b)
    return new Promise((resolve) => answers.push(resolve))
  }, 'tab')
const answer = async (s: Sent) => {
  answers.shift()!(s)
  await vi.advanceTimersByTimeAsync(0)
}

beforeEach(() => {
  vi.useFakeTimers()
  sent = []
  answers = []
})
afterEach(() => vi.useRealTimers())

test('sends one at a time and folds what piled up into the last screen', async () => {
  const q = queue()
  for (const screen of ['c1', 'c2', 'c3', 'c4']) q.see(maps, { screen })
  expect(sent.map((b) => b.screen)).toEqual(['c1'])
  expect(q.unsaved(maps)?.screen).toBe('c4')
  await answer('saved')
  expect(sent.map((b) => [b.screen, b.seq])).toEqual([['c1', 1], ['c4', 4]])
  await answer('saved')
  expect([q.busy(), q.unsaved(maps)]).toEqual([false, undefined])
})

test('folding keeps done and the picks made on cards', async () => {
  const q = queue()
  q.see(slices, { screen: 'x' })
  q.see(maps, { screen: 'c1', fresh: true })
  q.see(maps, { screen: 'c1', cards: { c1: 2 } })
  q.see(maps, { screen: null, done: true })
  q.see(maps, { screen: 'c2', cards: { c2: 0 } })
  await answer('saved')
  expect(sent[1]).toMatchObject({ screen: 'c2', done: true, fresh: true, cards: { c1: 2, c2: 0 } })
})

test('a failed save waits, then goes again with the time that passed', async () => {
  const q = queue()
  q.see(maps, { screen: null, done: true })
  await answer('failed')
  expect(sent).toHaveLength(1)
  await q.settled() // 실패한 저장을 기다리느라 목록이 멈추지 않는다
  await vi.advanceTimersByTimeAsync(2_000)
  expect(sent[1]).toMatchObject({ screen: null, done: true, seq: 1, age: 2_000 })
  await answer('failed')
  q.see(maps, { screen: 'c1' }) // 화면을 넘기면 기다리지 않고 다시 보낸다
  expect(sent[2]).toMatchObject({ screen: 'c1', done: true, seq: 2, age: 0 })
})

test('a refused save is dropped', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  const q = queue()
  q.see(maps, { screen: 'gone' })
  await answer('refused')
  await vi.advanceTimersByTimeAsync(120_000)
  expect([sent.length, q.busy()]).toEqual([1, false])
})

test('closing the tab sends everything at once', () => {
  const q = queue()
  q.see(maps, { screen: 'c1' })
  q.see(maps, { screen: 'c2' })
  q.see(slices, { screen: 's1' })
  q.flush()
  expect(sent.map((b) => b.screen)).toEqual(['c1', 'c2', 's1'])
})

test('urlIndex reads ?step= and ?card=, and starts over when they are out of range', () => {
  // 카드 3장, 문제 2개, 끝 화면
  expect([urlIndex('1', '3', 3, 5), urlIndex('1', null, 3, 5), urlIndex('1', '9', 3, 5)]).toEqual([2, 0, 0])
  expect([urlIndex('2', null, 3, 5), urlIndex('4', null, 3, 5), urlIndex('5', null, 3, 5)]).toEqual([3, 5, 0])
  expect([urlIndex(null, null, 3, 5), urlIndex('x', null, 3, 5), urlIndex('0', null, 3, 5)]).toEqual([0, 0, 0])
  expect(stepNumber(5, 3)).toBe(4)
})
