import { sql } from 'drizzle-orm'
import { beforeEach, expect, test } from 'vitest'
import type { ContentBundle } from '@/content/build'
import type { Round } from '@/content/schema'
import { user } from '@/db/auth-schema'
import type { Db } from '@/db/client'
import { setRoundExtras } from '@/mastery/repo'
import { getPlace, getPlaces, lessonScreens, placeIndex, savePlace, type SeenPlace } from '@/progress/place'
import { completeRound, getHomeProgress, getLastPosition, saveStep } from '@/progress/repo'
import { testDb } from './helpers/db.ts'

let db: Db
const uid = 'u1'
const t = (m: number) => new Date(Date.UTC(2026, 11, 31, 0, m))
const round: Round = { id: 'maps', concepts: [], card: 'c1', moreCards: ['c2', 'c3'], practice: ['q1'], assessment: ['r1'] }
const other: Round = { id: 'slices', concepts: [], card: 'd1', practice: ['q9'], assessment: [] }
const content = { curriculum: { units: [{ id: 'basics', title: { ko: '기초' }, rounds: [round, other] }] }, problems: { x1: {} }, concepts: [], pitfalls: [] } as unknown as ContentBundle
const ids = lessonScreens(round)

beforeEach(async () => {
  db = await testDb()
  await db.insert(user).values([
    { id: uid, name: 'A', email: 'a@example.test' },
    { id: 'u2', name: 'B', email: 'b@example.test' },
  ])
})

const see = (index: number, o: Partial<SeenPlace> = {}, r = round) =>
  savePlace(db, uid, 'go', 'basics', r, { ids: lessonScreens(r), index, done: false, fresh: false, cards: {}, tab: 'a', seq: 1, seenAt: t(0), ...o })
const place = async (r = round) => {
  const p = await getPlace(db, uid, 'go', 'basics', r)
  return p && placeIndex(lessonScreens(r), p)
}

test('placeIndex finds the screen by name, then by the nearest number', () => {
  expect(placeIndex(ids, { screen: 'c3', position: 1 })).toBe(2) // 앞에 화면이 생기거나 빠져서 번호가 달라졌다
  expect(placeIndex(ids, { screen: 'gone', position: 2 })).toBe(1)
  expect(placeIndex(ids, { screen: 'gone', position: 99 })).toBe(4) // 화면이 줄었다
  expect(placeIndex(ids, { screen: 'gone', position: 0 })).toBe(0)
  expect(placeIndex(ids, { screen: null, position: 3 })).toBe(5) // 끝 화면은 화면 수가 바뀌어도 끝 화면이다
})

test('a card that was only read is remembered, per lesson and per user', async () => {
  expect(await place()).toBeNull()
  await see(2, { seq: 1 })
  await see(1, { seq: 2 }, other)
  expect([await place(), await place(other)]).toEqual([2, 1])
  expect(await getPlace(db, 'u2', 'go', 'basics', round)).toBeNull()
  expect(await getPlace(db, uid, 'python', 'basics', round)).toBeNull()
})

test('saves from one tab that arrive out of order keep the later screen', async () => {
  await see(3, { seq: 7, seenAt: t(1) })
  await see(1, { seq: 6, seenAt: t(2) }) // 먼저 본 화면이 늦게 도착해서 본 때가 더 늦어 보인다
  expect(await place()).toBe(3)
  expect((await getHomeProgress(db, uid, 'go')).last).toMatchObject({ step: 2 })
})

test('between tabs the later view wins, even when an old failed save is sent again', async () => {
  await see(3, { tab: 'a', seq: 9, seenAt: t(5) })
  await see(1, { tab: 'b', seq: 1, seenAt: t(6) })
  expect(await place()).toBe(1)
  await see(4, { tab: 'a', seq: 10, seenAt: t(3) })
  expect(await place()).toBe(1)
})

test('going back does not undo completion, and only done completes', async () => {
  await see(5, { seq: 1 })
  expect((await getHomeProgress(db, uid, 'go')).completed).toEqual([]) // 끝 화면까지 넘겨 보기만 했다
  await see(5, { seq: 2, done: true, seenAt: t(1) })
  await see(1, { seq: 3, seenAt: t(2) })
  expect((await getHomeProgress(db, uid, 'go')).completed).toEqual(['basics/maps'])
  expect(await getPlace(db, uid, 'go', 'basics', round)).toMatchObject({ screen: 'c2', completed: true })
  const r = (await db.execute(sql`select completed_at from round_progress`)) as unknown as { rows: { completed_at: Date }[] }
  expect(new Date(r.rows[0]!.completed_at)).toEqual(t(1))
})

test('a late "done" still completes without moving the place', async () => {
  await see(2, { tab: 'b', seq: 1, seenAt: t(9) })
  await see(5, { tab: 'a', seq: 4, seenAt: t(8), done: true })
  expect(await place()).toBe(2)
  expect((await getHomeProgress(db, uid, 'go')).completed).toEqual(['basics/maps'])
})

test('picks on cards add up until the lesson is opened anew', async () => {
  await see(0, { seq: 1, cards: { c1: 2 } })
  await see(1, { seq: 2, cards: { c2: 0 } })
  expect((await getPlace(db, uid, 'go', 'basics', round))!.cards).toEqual({ c1: 2, c2: 0 })
  await see(0, { seq: 3, fresh: true })
  expect((await getPlace(db, uid, 'go', 'basics', round))!.cards).toEqual({})
})

test('records made before places were kept open at their step', async () => {
  await saveStep(db, uid, 'go', 'basics', 'maps', 2, t(0)) // 카드 세 장 뒤의 첫 문제
  await completeRound(db, uid, 'go', 'basics', 'slices', t(1))
  expect([await place(), await place(other)]).toEqual([3, 2])
})

test('getPlaces counts the review problems added to the lesson', async () => {
  await see(1)
  await setRoundExtras(db, uid, 'go', 'basics', 'maps', ['x1', 'removed'])
  expect(Object.fromEntries(await getPlaces(db, uid, 'go', content))).toEqual({ 'basics/maps': { index: 1, total: 6, completed: false } })
})

test('the last place across languages follows the time it was seen', async () => {
  await see(1, { seenAt: t(5) })
  await savePlace(db, uid, 'python', 'basics', round, { ids, index: 2, done: false, fresh: false, cards: {}, tab: 'b', seq: 1, seenAt: t(4) })
  expect(await getLastPosition(db, uid)).toMatchObject({ language: 'go' })
})

test('without the table the site still works from the step number', async () => {
  await db.execute(sql`drop table round_place`)
  await see(3)
  await see(5, { seq: 2, done: true, seenAt: t(1) }, other)
  expect(await place()).toBe(3)
  expect((await getHomeProgress(db, uid, 'go')).completed).toEqual(['basics/slices'])
  expect((await getPlaces(db, uid, 'go', content)).get('basics/maps')).toEqual({ index: 3, total: 5, completed: false })
})
