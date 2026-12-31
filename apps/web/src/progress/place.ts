// 레슨에서 마지막으로 보던 화면 (round_place). "끝낸 것"은 round_progress.completed_at에 따로 있고 여기서는 읽기만 한다.
// db를 받아서 테스트가 메모리 DB로 돌린다.
import { and, eq, sql } from 'drizzle-orm'
import type { ContentBundle } from '../content/build.ts'
import type { Round } from '../content/schema.ts'
import type { Db } from '../db/client.ts'
import { roundPlace, roundProgress } from '../db/schema.ts'
import type { LanguageId } from '../languages.ts'
import { stepIndex, stepNumber, urlIndex } from '../learn/stepNumber.ts'
import { completeRound, saveStep } from './repo.ts'

// 레슨의 화면을 나오는 순서대로. 그 레슨의 것만 있다. 복습은 오늘 복습에서만 한다.
export function lessonScreens(round: Round): string[] {
  return [round.card, ...(round.moreCards ?? []), ...round.practice, ...round.assessment]
}

export const cardCount = (round: Round) => 1 + (round.moreCards?.length ?? 0)

type Saved = { screen: string | null; position: number }

// 저장한 화면의 자리(0부터). 끝 화면은 화면 수와 같다. 그 화면이 없어졌으면 있던 번호에서 가장 가까운 화면이다.
export function placeIndex(ids: string[], saved: Saved): number {
  if (saved.screen === null) return ids.length
  const at = ids.indexOf(saved.screen)
  return at >= 0 ? at : Math.min(Math.max(saved.position, 1), ids.length) - 1
}

// 레슨을 열 자리. 주소에 단계(?step=)가 있으면 그것, 없으면 보던 화면, 그것도 없으면 처음이다. 끝 화면 뒤로는 선택 문제다.
// 전에는 다른 레슨의 복습이 끝에 붙어 단계 번호에도 들어갔다. 그 화면이나 그 뒤의 끝 화면을 가리키던 주소를 새로고침하면
// 엉뚱한 선택 문제나 첫 화면이 열리니 저장된 자리로 연다.
export function openIndex(ids: string[], place: Saved | null, url: { step?: string; card?: string }, n: { cards: number; optional: number }): number {
  if (url.step === undefined) return place ? placeIndex(ids, place) : 0
  const step = Number(url.step)
  const past = (index: number) => step > stepNumber(index, n.cards)
  const gone = !!place?.screen && !ids.includes(place.screen)
  if (place && ((gone && past(ids.length - 1)) || (place.screen === null && past(ids.length + n.optional)))) return placeIndex(ids, place)
  return urlIndex(url.step, url.card ?? null, n.cards, ids.length + n.optional)
}

// index: 보던 화면의 자리(0부터). total과 같으면 끝 화면이다.
export type LessonPlace = { index: number; total: number; completed: boolean }

export type OpenPlace = Saved & { completed: boolean; cards: Record<string, number> }

// 이 표가 아직 없는 DB에서도 사이트가 돌게 한다. 그때는 예전처럼 단계 번호로만 이어진다.
async function withoutTable<T>(q: Promise<T>, fallback: T): Promise<T> {
  try {
    return await q
  } catch (e) {
    const code = (e as { code?: string }).code ?? (e as { cause?: { code?: string } }).cause?.code
    if (code === '42P01') return fallback
    throw e
  }
}

// round_place가 없던 때의 기록. 끝냈으면 끝 화면, 아니면 단계 번호가 가리키는 화면이다.
function fromStep(round: Round, r: { step: number; completedAt: Date | null }): Saved {
  if (r.completedAt) return { screen: null, position: lessonScreens(round).length + 1 }
  return { screen: '', position: stepIndex(r.step, cardCount(round)) + 1 }
}

// 레슨을 열 때 이어 볼 화면. 연 적이 없으면 null.
export async function getPlace(db: Db, userId: string, language: LanguageId, unitId: string, round: Round): Promise<OpenPlace | null> {
  const one = (t: typeof roundPlace | typeof roundProgress) => and(eq(t.userId, userId), eq(t.language, language), eq(t.unitId, unitId), eq(t.roundId, round.id))
  const [[progress], [place]] = await Promise.all([
    db.select().from(roundProgress).where(one(roundProgress)),
    withoutTable(db.select().from(roundPlace).where(one(roundPlace)), []),
  ])
  if (!progress && !place) return null
  const { screen, position } = place ?? fromStep(round, progress!)
  return { screen, position, completed: !!progress?.completedAt, cards: place?.cards ?? {} }
}

type PlaceRows = { progress: (typeof roundProgress.$inferSelect)[]; places: (typeof roundPlace.$inferSelect)[] }

// 한 사람의 기록. language를 안 주면 모든 언어의 것을 한 번에 읽는다.
export async function getPlaceRows(db: Db, userId: string, language?: LanguageId): Promise<PlaceRows> {
  const mine = (t: typeof roundPlace | typeof roundProgress) => and(eq(t.userId, userId), language && eq(t.language, language))
  const [progress, places] = await Promise.all([
    db.select().from(roundProgress).where(mine(roundProgress)),
    withoutTable(db.select().from(roundPlace).where(mine(roundPlace)), []),
  ])
  return { progress, places }
}

// 한 언어의 레슨마다 보던 화면 (단원 id/회차 id → 자리). 목록과 메인이 쓴다.
export async function getPlaces(db: Db, userId: string, language: LanguageId, content: ContentBundle): Promise<Map<string, LessonPlace>> {
  return placesOf(content, await getPlaceRows(db, userId, language))
}

export function placesOf(content: ContentBundle, { progress, places }: PlaceRows): Map<string, LessonPlace> {
  const of = <T extends { unitId: string; roundId: string }>(rows: T[]) => new Map(rows.map((r) => [`${r.unitId}/${r.roundId}`, r]))
  const [byProgress, byPlace] = [of(progress), of(places)]
  const out = new Map<string, LessonPlace>()
  for (const u of content.curriculum.units) {
    for (const round of u.rounds) {
      const key = `${u.id}/${round.id}`
      const [p, saved] = [byProgress.get(key), byPlace.get(key)]
      if (!p && !saved) continue
      const ids = lessonScreens(round)
      out.set(key, { index: placeIndex(ids, saved ?? fromStep(round, p!)), total: ids.length, completed: !!p?.completedAt })
    }
  }
  return out
}

// index: 지금 보는 화면의 자리. done: 문제를 다 풀고 끝 화면에 왔다. fresh: 레슨을 새로 열었으니 전에 고른 카드는 잊는다.
export type SeenPlace = { ids: string[]; index: number; done: boolean; fresh: boolean; cards: Record<string, number>; tab: string; seq: number; seenAt: Date }

// 보던 화면을 남긴다. 더 나중에 본 것이 이미 있으면 화면은 그대로 두고, 끝낸 것과 카드에서 고른 것만 더한다.
export async function savePlace(db: Db, userId: string, language: LanguageId, unitId: string, round: Round, s: SeenPlace): Promise<void> {
  const t = roundPlace
  const newer = sql`(case when ${t.tab} = excluded.tab then ${t.seq} < excluded.seq else ${t.seenAt} <= excluded.seen_at end)`
  const latest = (column: typeof t.screen | typeof t.position | typeof t.seenAt | typeof t.tab | typeof t.seq) =>
    sql`case when ${newer} then ${sql.raw(`excluded."${column.name}"`)} else ${column} end`
  const { tab, seq, seenAt, cards } = s
  const [now] = await withoutTable(
    db
      .insert(t)
      .values({ userId, language, unitId, roundId: round.id, screen: s.ids[s.index] ?? null, position: s.index + 1, tab, seq, seenAt, cards })
      .onConflictDoUpdate({
        target: [t.userId, t.language, t.unitId, t.roundId],
        set: {
          screen: latest(t.screen),
          position: latest(t.position),
          seenAt: latest(t.seenAt),
          tab: latest(t.tab),
          seq: latest(t.seq),
          cards: s.fresh ? sql`excluded.cards` : sql`${t.cards} || excluded.cards`,
        },
      })
      .returning({ tab: t.tab, seq: t.seq }),
    [{ tab, seq }],
  )
  const step = stepNumber(Math.min(s.index, s.ids.length - 1), cardCount(round))
  if (now?.tab === tab && now.seq === seq) await saveStep(db, userId, language, unitId, round.id, step, seenAt)
  if (s.done) await completeRound(db, userId, language, unitId, round.id, seenAt)
}
