// 메인(/)이 그리는 기록. 언어마다 따로 묻지 않고 한 사람의 기록을 표마다 한 번에 읽어서 언어로 나눈다.
// db를 받아서 테스트가 메모리 DB로 돌린다.
import type { ContentBundle } from '../content/build.ts'
import type { Db } from '../db/client.ts'
import type { LanguageId } from '../languages.ts'
import { getReviewPlans, type ReviewPlan } from '../mastery/repo.ts'
import { getPlaceRows, placesOf, type LessonPlace } from './place.ts'
import { progressOf, type HomeProgress } from './repo.ts'

// lastAt: 이 언어를 마지막으로 본 때(ms). 연 적이 없으면 0.
export type LanguageRecord = { progress: HomeProgress; places: Map<string, LessonPlace>; review: ReviewPlan; lastAt: number }

const NO_REVIEW: ReviewPlan = { ids: [], nextAt: null }

// 읽지 못한 언어는 null이다. 한 언어가 실패해도 나머지는 나오고, 복습을 못 읽어도 보던 화면은 나온다.
export async function getHomeRecords(
  db: Db,
  userId: string,
  languages: LanguageId[],
  contentOf: (l: LanguageId) => ContentBundle,
  now: Date,
): Promise<Map<LanguageId, LanguageRecord | null>> {
  const lost = (what: string) => (e: unknown) => {
    console.error(`main page: could not read ${what}`, e)
    return null
  }
  const [rows, plans] = await Promise.all([getPlaceRows(db, userId).catch(lost('progress')), getReviewPlans(db, userId).catch(lost('reviews'))])
  const read = (language: LanguageId): LanguageRecord | null => {
    if (!rows) return null
    try {
      const content = contentOf(language)
      const mine = <T extends { language: string }>(all: T[]) => all.filter((r) => r.language === language)
      const progress = mine(rows.progress)
      const done = progress.map((p) => ({ unitId: p.unitId, roundId: p.roundId, at: p.completedAt }))
      return {
        progress: progressOf(progress),
        places: placesOf(content, { progress, places: mine(rows.places) }),
        review: plans?.(language, content, done, now) ?? NO_REVIEW,
        lastAt: Math.max(0, ...progress.map((p) => p.updatedAt.getTime())),
      }
    } catch (e) {
      return lost(language)(e)
    }
  }
  return new Map(languages.map((l) => [l, read(l)]))
}
