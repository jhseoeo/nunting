// 레슨 화면이 보던 자리를 알린다 (progress/placeClient.ts). 화면은 답을 기다리지 않는다.
import { z } from 'zod'
import { getUser } from '@/auth/server'
import { findRound, getContent, getProblem } from '@/content/server'
import { getDb } from '@/db/client'
import { openLanguage } from '@/languages'
import { storedRoundExtras } from '@/mastery/repo'
import { lessonScreens, savePlace } from '@/progress/place'

const MAX_AGE = 7 * 24 * 3600_000

const Body = z.object({
  language: z.string(),
  unitId: z.string(),
  roundId: z.string(),
  screen: z.string().nullable(),
  done: z.boolean(),
  fresh: z.boolean(),
  cards: z.record(z.string(), z.number().int().min(0).max(20)),
  tab: z.string().min(1).max(64),
  seq: z.number().int().min(0).max(1_000_000_000),
  age: z.number(),
})

const refuse = (status: number) => new Response(null, { status })

export async function POST(request: Request): Promise<Response> {
  const user = await getUser()
  if (!user) return refuse(401)
  // 브라우저가 보낸 것이라 믿지 않는다. 열린 언어의 있는 레슨, 그 레슨의 화면이어야 한다.
  const parsed = Body.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return refuse(400)
  const { language: raw, unitId, roundId, screen, done, fresh, tab, seq, age } = parsed.data
  const language = openLanguage(raw)
  const found = language && findRound(language, unitId, roundId)
  if (!found) return refuse(400)
  const db = getDb()
  const ids = lessonScreens(found.round, await storedRoundExtras(db, user.id, language, getContent(language), unitId, roundId))
  const index = screen === null ? ids.length : ids.indexOf(screen)
  if (index < 0) return refuse(400)
  const cards = Object.fromEntries(Object.entries(parsed.data.cards).filter(([id]) => ids.includes(id) && getProblem(language, id)?.type === 'card'))
  const seenAt = new Date(Date.now() - Math.min(Math.max(age, 0), MAX_AGE))
  await savePlace(db, user.id, language, unitId, found.round, { ids, index, done, fresh, cards, tab, seq, seenAt })
  return new Response(null, { status: 204 })
}
