// 메인(/)이 상태마다 무엇을 보이는지. 화면으로 보는 것은 e2e/home.spec.ts.
import { sql } from 'drizzle-orm'
import { beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { buildContentBundle, type BundledProblem, type ContentBundle } from '@/content/build'
import { user } from '@/db/auth-schema'
import type { Db } from '@/db/client'
import { firstLine, peekOf, PEEK_LINES } from '@/home/peek'
import { homeView, type HomeView } from '@/home/view'
import type { LanguageId } from '@/languages'
import { getReviewStatus, openReview, recordAndLearn } from '@/mastery/repo'
import { getHomeRecords } from '@/progress/home'
import { lessonScreens, savePlace } from '@/progress/place'
import { testDb } from './helpers/db.ts'

const OPEN: LanguageId[] = ['go', 'python', 'typescript']
const uid = 'u1'
const T0 = new Date('2026-12-14T00:00:00Z')
const at = (days: number) => new Date(T0.getTime() + days * 86_400_000)
let all: Record<string, ContentBundle>
let db: Db

beforeAll(async () => {
  all = Object.fromEntries(await Promise.all(OPEN.map(async (l) => [l, await buildContentBundle(`test/fixtures/content/${l}`, { includeCandidates: false })] as const)))
  // 확인용 Go 순서에는 maps 다음이 없다. 이어지는 레슨이 있는 순서로 본다.
  all.go!.curriculum.outline = [{ title: { ko: '기초' }, lessons: [{ round: 'maps' }, { round: 'functions' }] }]
})
beforeEach(async () => {
  db = await testDb()
  await db.insert(user).values({ id: uid, name: 'A', email: 'a@example.test' })
})

const contentOf = (l: LanguageId) => all[l]!
const lessons = (l: LanguageId) => contentOf(l).curriculum.units.flatMap((u) => u.rounds.map((round) => ({ unitId: u.id, round })))
let seq = 0
// index가 화면 수와 같으면 끝 화면
async function see(l: LanguageId, roundId: string, index: number, o: { done?: boolean; at?: Date } = {}) {
  const { unitId, round } = lessons(l).find((x) => x.round.id === roundId)!
  await savePlace(db, uid, l, unitId, round, { ids: lessonScreens(round), index, done: o.done ?? false, fresh: false, cards: {}, tab: 'a', seq: ++seq, seenAt: o.at ?? T0 })
}
const finish = async (l: LanguageId, when = T0) => {
  for (const { round } of lessons(l)) await see(l, round.id, lessonScreens(round).length, { done: true, at: when })
}
const solve = (l: LanguageId, id: string, when = T0) => recordAndLearn(db, uid, l, contentOf(l).problems[id]!, { result: 'correct' }, when)
const home = async (now = T0): Promise<HomeView> => homeView(await getHomeRecords(db, uid, OPEN, contentOf, now), contentOf, 'ko')
const lang = (v: HomeView, id: LanguageId) => v.languages.find((l) => l.id === id)!

test('someone who opened nothing chooses a language', async () => {
  const v = await home()
  expect(v).toMatchObject({ newcomer: true, seats: [], due: [], finished: [], failed: false, allDone: false, nextAt: null })
  expect(v.languages.map((l) => [l.id, l.open])).toEqual([['go', true], ['python', true], ['typescript', true], ['rust', false]])
  expect(lang(v, 'go').upcoming?.kind).toBe('first')
})

test('the card is the screen last seen in any language, and the others follow in that order', async () => {
  await see('go', 'maps', 2, { at: at(1) })
  await see('typescript', 'erased-types', 1, { at: at(3) })
  await see('python', 'falsy-values', 0, { at: at(2) })
  const v = await home(at(3))
  expect(v.newcomer).toBe(false)
  expect(v.seats.map((l) => [l.id, l.seat.kind, l.seat.n, l.seat.total])).toEqual([['typescript', 'seen', 2, 6], ['python', 'seen', 1, expect.any(Number)], ['go', 'seen', 3, 5]])
  expect(v.seats[0]!.seat).toMatchObject({ screen: 'card.erased-types.002', href: '/learn/typescript/types/erased-types', next: null })
})

test('a lesson seen to the end with nothing solved stays on the card and offers the next one', async () => {
  await see('go', 'maps', 5)
  const { seat } = (await home()).seats[0]!
  expect(seat).toMatchObject({ kind: 'unsolved', total: 5, screen: 'quiz.maps.001', next: { href: expect.stringMatching(/\/functions$/) } })
})

test('rereading a finished lesson says so and offers the next one', async () => {
  await see('go', 'maps', 5, { done: true })
  await see('go', 'maps', 1, { at: at(1) })
  const { seat } = (await home()).seats[0]!
  expect(seat).toMatchObject({ kind: 'again', n: 2, screen: 'quiz.maps.001', next: { href: expect.stringMatching(/\/functions$/) } })
})

test('right after finishing a lesson the card is the next lesson, at the screen last seen there', async () => {
  await see('go', 'maps', 5, { done: true, at: at(1) })
  let v = await home()
  expect(v.seats[0]!.seat).toMatchObject({ kind: 'next', n: 1, total: 2, screen: 'card.functions.001', finished: 'map', next: null })
  expect(lang(v, 'go')).toMatchObject({ done: 1, upcoming: null })
  await see('go', 'functions', 1) // 다음 레슨을 먼저 조금 봐 두었다
  v = await home()
  expect(v.seats[0]!.seat).toMatchObject({ kind: 'seen', n: 2, screen: 'quiz.functions.001' })
})

test('one language finished: no card to resume, and it is not called everything', async () => {
  await finish('go')
  const v = await home()
  expect(v).toMatchObject({ seats: [], newcomer: false, allDone: false })
  expect(v.finished.map((l) => l.id)).toEqual(['go'])
  await see('python', 'falsy-values', 1, { at: at(-1) }) // 더 전에 보던 다른 언어가 카드가 된다
  expect((await home()).seats.map((l) => l.id)).toEqual(['python'])
})

test('everything finished: the due review is the card, and without one the next time is known', async () => {
  for (const l of OPEN) await finish(l)
  await solve('go', 'quiz.maps.001')
  let v = await home()
  expect(v).toMatchObject({ seats: [], due: [], allDone: true })
  expect(v.nextAt).not.toBeNull()
  v = await home(at(4))
  expect(v.due.map((l) => l.id)).toContain('go')
})

test('the review count and first problem match what the review opens, and looking saves nothing', async () => {
  await see('go', 'maps', 5, { done: true })
  await solve('go', 'quiz.maps.001')
  const now = at(4)
  const ids = lang(await home(now), 'go').due
  const rows = (await db.execute(sql`select count(*) as n from round_extras`)) as unknown as { rows: { n: number }[] }
  expect(Number(rows.rows[0]!.n)).toBe(0)
  expect((await getReviewStatus(db, uid, 'go', contentOf('go'), now)).due).toBe(ids.length)
  expect(ids).toEqual(await openReview(db, uid, 'go', contentOf('go'), { resuming: false, now }))
})

test('one unreadable language does not hide the others, and nobody is taken for a newcomer', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  await see('typescript', 'erased-types', 1)
  const broken = (l: LanguageId) => {
    if (l === 'python') throw new Error('broken')
    return contentOf(l)
  }
  const v = homeView(await getHomeRecords(db, uid, OPEN, broken, T0), contentOf, 'ko')
  expect(v.seats.map((l) => l.id)).toEqual(['typescript'])
  expect(lang(v, 'python')).toMatchObject({ failed: true, open: true, total: expect.any(Number) })
  expect(lang(v, 'go').failed).toBe(false)

  await db.execute(sql`drop table attempt`) // 복습을 못 읽어도 보던 화면은 나온다
  expect((await home()).seats.map((l) => l.id)).toEqual(['typescript'])
  await db.execute(sql`drop table round_progress`)
  expect(await home()).toMatchObject({ newcomer: false, failed: true, seats: [], finished: [] })
  vi.restoreAllMocks()
})

// 카드에는 문제를 풀기 전에 레슨이 이미 보여 주는 것만 나온다.
test('nothing but the code on that screen or the request leaves the server', async () => {
  const secret = (p: BundledProblem): string[] =>
    p.type === 'review'
      ? [...p.review.issues.map((i) => i.explanation.ko), p.review.summary.explanation.ko, ...(p.files.examples ?? []).map((f) => f.content), ...(p.files.tests ?? []).map((f) => f.content)]
      : p.type === 'brief'
        ? p.brief.conditions.flatMap((c) => [c.text.ko, c.explanation.ko])
        : p.type === 'quiz'
          ? [p.quiz.explanation.ko]
          : p.type === 'write'
            ? [p.write.explanation.ko, ...(p.files.tests ?? []).map((f) => f.content)]
            : [p.prompt.ko, p.card.expectedOutput]
  let requests = 0
  for (const l of OPEN)
    for (const p of Object.values(contentOf(l).problems)) {
      const peek = await peekOf(p, 'ko')
      if (p.type === 'brief') {
        expect(peek).toEqual({ kind: 'request', text: p.brief.request.ko })
        requests++
      } else {
        const shown = (p.files.example ?? p.files.code ?? p.files.starter)!
        if (peek?.kind !== 'code') throw new Error(`${p.id} has no code`)
        expect(Object.keys(peek).sort()).toEqual(['files', 'from', 'kind', 'lines'])
        const text = peek.lines.map((x) => x.tokens.map((t) => t.content).join(''))
        expect(text, p.id).toEqual(shown[0]!.content.split('\n').slice(peek.from - 1, peek.from - 1 + text.length))
        expect(text.length).toBeLessThanOrEqual(PEEK_LINES)
      }
      for (const s of secret(p)) if (s.length > 12) expect(JSON.stringify(peek), p.id).not.toContain(s)
    }
  expect(requests).toBeGreaterThan(0)
  expect(await peekOf(undefined, 'ko')).toBeNull()
})

test('a long file starts after its imports and still fills the card', () => {
  const body = (n: number) => Array.from({ length: n }, (_, i) => `line ${i}`)
  expect(firstLine(['package main', '', 'import "fmt"', '', ...body(5)])).toBe(0) // 다 들어간다
  expect(firstLine(['package main', '', 'import (', '\t"fmt"', '\t"os"', ')', '', ...body(20)])).toBe(7)
  expect(firstLine(['from a import (', '    b,', ')', 'import c', '', ...body(20)])).toBe(5)
  expect(firstLine(["import { a } from './a'", '', ...body(12)])).toBe(1) // 끝까지 채운다
})
