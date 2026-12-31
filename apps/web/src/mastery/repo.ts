// 숙련도 저장. 시도 기록과 숙련도 갱신은 한 트랜잭션이다. 시도·숙련도·복습은 언어마다 따로다.
import { and, asc, desc, eq, gt, gte, inArray, isNotNull, max, sql } from 'drizzle-orm'
import type { BundledProblem, ContentBundle } from '../content/build.ts'
import { isClean } from '../content/clean.ts'
import type { Round } from '../content/schema.ts'
import type { Db } from '../db/client.ts'
import type { LanguageId } from '../languages.ts'
import { attempt, roundExtras, roundProgress, skill } from '../db/schema.ts'
import type { AttemptResult } from '../progress/repo.ts'
import { answersNow, isFirstAnswer, stepOutcome, type AnswerDetail, type AttemptRow, type StepOutcome } from '../progress/results.ts'
import { applyOutcome, MASTERY, outcomesFor, type SkillEvent, type SkillKind, type SkillState } from './rules.ts'
import { nextReviewAt, pickReview } from './schedule.ts'

export { isFirstAnswer }

type SkillRow = typeof skill.$inferSelect

const ROUND_KEY = [roundExtras.userId, roundExtras.language, roundExtras.unitId, roundExtras.roundId]

function toState(r: SkillRow): SkillState {
  return {
    kind: r.kind as SkillKind,
    tagId: r.tagId,
    count: r.count,
    problems: r.problems,
    lastCountedAt: r.lastCountedAt,
    dueAt: r.dueAt,
    firstCaughtAt: r.firstCaughtAt,
    masteredAt: r.masteredAt,
    updatedAt: r.updatedAt,
  }
}

// 리뷰·조건 쓰기는 첫 답만 센다. 피드백이나 정답을 본 뒤에 다시 낸 답은 도감과 복습 날짜를 바꾸지 않는다.
// 새로고침하고 다시 내도 같게 하려고 화면이 아니라 시도 기록으로 정한다. 하루 뒤의 복습은 새 답이라 최근 기록만 본다.
export async function firstAnswerGiven(db: Db, userId: string, language: LanguageId, problemId: string, now: Date): Promise<boolean> {
  const since = new Date(now.getTime() - MASTERY.minGapHours * 3600_000)
  const rows = await db
    .select({ detail: attempt.detail })
    .from(attempt)
    .where(and(eq(attempt.userId, userId), eq(attempt.language, language), eq(attempt.problemId, problemId), gt(attempt.createdAt, since)))
  return rows.some((r) => isFirstAnswer(r.detail as AnswerDetail | null))
}

// 정답을 보여 줘도 되는지 확인하고 본 것을 남긴다. 답을 낸 적이 없으면 false.
// 채점받지 못한 채 정답을 본 뒤에 낸 답도 첫 답이 아니다.
export async function revealAnswer(db: Db, userId: string, language: LanguageId, problemId: string): Promise<boolean> {
  const [last] = await db
    .select({ id: attempt.id })
    .from(attempt)
    .where(and(eq(attempt.userId, userId), eq(attempt.language, language), eq(attempt.problemId, problemId)))
    .orderBy(desc(attempt.id))
    .limit(1)
  if (!last) return false
  await db
    .update(attempt)
    .set({ detail: sql`coalesce(${attempt.detail}, '{}'::jsonb) || '{"revealed": true}'::jsonb` })
    .where(eq(attempt.id, last.id))
  return true
}

// 이 문제에 낸 답의 기록 (오래된 것부터). 숨긴 피드백이 들어 있으니 답을 연 뒤에만 부른다.
export async function getWithheld(db: Db, userId: string, language: LanguageId, problem: { id: string; revision?: number }): Promise<AnswerDetail[]> {
  const rows = await db
    .select({ detail: attempt.detail })
    .from(attempt)
    .where(and(eq(attempt.userId, userId), eq(attempt.language, language), eq(attempt.problemId, problem.id)))
    .orderBy(asc(attempt.id))
  return answersNow(problem, rows as { detail: AnswerDetail | null }[]).flatMap((r) => r.detail ?? [])
}

export async function recordAndLearn(
  db: Db,
  userId: string,
  language: LanguageId,
  problem: BundledProblem,
  // keyResults: 리뷰 issue별·조건 쓰기 조건별 결과 (outcomesFor). retry면 시도만 남기고 숙련도는 그대로 둔다.
  a: { result: AttemptResult; detail?: object; keyResults?: AttemptResult[]; retry?: boolean },
  now = new Date(),
): Promise<SkillEvent[]> {
  const outcomes = a.retry ? [] : outcomesFor(problem, a.result, a.keyResults)
  const noted = a.retry ? { ...a.detail, retry: true } : (a.detail ?? null)
  const detail = problem.revision ? { ...noted, revision: problem.revision } : noted
  return db.transaction(async (tx) => {
    // 사용자마다 한 번에 하나씩. 아직 없는 skill 행은 FOR UPDATE로 잠글 수 없어서, 탭 두 개에서 동시에 처음 기록하면
    // 한쪽 갱신이 사라질 수 있다.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${userId}))`)
    await tx
      .insert(attempt)
      .values({ userId, language, problemId: problem.id, type: problem.type, result: a.result, detail, createdAt: now })
    const tags = outcomes.map((o) => o.tagId)
    const rows =
      tags.length === 0
        ? []
        : await tx
            .select()
            .from(skill)
            .where(and(eq(skill.userId, userId), eq(skill.language, language), inArray(skill.tagId, tags)))
            .for('update')
    const prev = new Map(rows.map((r) => [`${r.kind}:${r.tagId}`, toState(r)]))
    const events: SkillEvent[] = []
    for (const o of outcomes) {
      const before = prev.get(`${o.kind}:${o.tagId}`)
      const { next, changed, event } = applyOutcome(before, o, problem.id, now)
      if (event) events.push(event)
      if (!changed) continue
      const { kind, tagId, ...values } = next
      await tx
        .insert(skill)
        .values({ userId, language, kind, tagId, ...values, updatedAt: now })
        .onConflictDoUpdate({ target: [skill.userId, skill.language, skill.kind, skill.tagId], set: { ...values, updatedAt: now } })
    }
    return events
  })
}

export async function getSkills(db: Db, userId: string, language: LanguageId): Promise<SkillState[]> {
  const rows = await db
    .select()
    .from(skill)
    .where(and(eq(skill.userId, userId), eq(skill.language, language))).orderBy(skill.kind, skill.tagId)
  return rows.map(toState)
}

// 배운 개념 = 끝낸 회차의 개념 ∪ 지금 회차의 개념(회차 밖에서는 null) ∪ 한 번이라도 센 개념 (설계 3.6 선행 개념 판단).
export async function getLearnedConcepts(db: Db, userId: string, language: LanguageId, content: ContentBundle, current: Round | null): Promise<Set<string>> {
  const learned = new Set(current?.concepts)
  const done = await db
    .select({ unitId: roundProgress.unitId, roundId: roundProgress.roundId })
    .from(roundProgress)
    .where(and(eq(roundProgress.userId, userId), eq(roundProgress.language, language), isNotNull(roundProgress.completedAt)))
  for (const d of done) {
    const r = content.curriculum.units.find((u) => u.id === d.unitId)?.rounds.find((r) => r.id === d.roundId)
    for (const c of r?.concepts ?? []) learned.add(c)
  }
  const counted = await db
    .select({ tagId: skill.tagId })
    .from(skill)
    .where(and(eq(skill.userId, userId), eq(skill.language, language), eq(skill.kind, 'concept'), gt(skill.count, 0)))
  for (const c of counted) learned.add(c.tagId)
  return learned
}

type DoneRound = { unitId: string; roundId: string; at: Date | null }

// 끝낸 레슨의 개념과 처음 끝낸 때. 변경 리뷰는 레슨을 끝낸 구조만 섞는다(schedule.ts).
export async function getFinishedConcepts(db: Db, userId: string, language: LanguageId, content: ContentBundle): Promise<Map<string, Date>> {
  const done = await db
    .select({ unitId: roundProgress.unitId, roundId: roundProgress.roundId, at: roundProgress.completedAt })
    .from(roundProgress)
    .where(and(eq(roundProgress.userId, userId), eq(roundProgress.language, language), isNotNull(roundProgress.completedAt)))
  return finishedConcepts(content, done)
}

function finishedConcepts(content: ContentBundle, done: DoneRound[]): Map<string, Date> {
  const finished = new Map<string, Date>()
  for (const d of done) {
    if (!d.at) continue
    const r = content.curriculum.units.find((u) => u.id === d.unitId)?.rounds.find((r) => r.id === d.roundId)
    for (const c of r?.concepts ?? []) if (!finished.has(c) || d.at < finished.get(c)!) finished.set(c, d.at)
  }
  return finished
}

export async function getLastAttempts(db: Db, userId: string, language: LanguageId): Promise<Map<string, Date>> {
  const rows = await db
    .select({ problemId: attempt.problemId, at: max(attempt.createdAt) })
    .from(attempt)
    .where(and(eq(attempt.userId, userId), eq(attempt.language, language)))
    .groupBy(attempt.problemId)
  return new Map(rows.flatMap((r) => (r.at ? [[r.problemId, new Date(r.at)] as const] : [])))
}

// 레슨을 새로 연 때를 적는다. 이어서 할 때는 처음 적은 때를 그대로 둔다 (getRoundAttempts가 이 뒤에 낸 답만 본다).
// problems는 전에 레슨 끝에 덧붙이던 복습 문제다. 이제 읽지 않고, 저장된 것은 건드리지 않는다.
export async function openRound(
  db: Db,
  userId: string,
  language: LanguageId,
  unitId: string,
  roundId: string,
  opts: { resuming: boolean; now: Date },
): Promise<void> {
  const row = db.insert(roundExtras).values({ userId, language, unitId, roundId, problems: [], createdAt: opts.now })
  await (opts.resuming ? row.onConflictDoNothing() : row.onConflictDoUpdate({ target: ROUND_KEY, set: { createdAt: opts.now } }))
}

// 이번에 연 회차나 오늘 복습에서 낸 답 (문제 id → 오래된 것부터). round_extras의 createdAt이 새로 연 때라
// 그 뒤의 시도만 본다. 새로고침과 이어서 하기는 그때를 바꾸지 않는다.
export async function getRoundAttempts(db: Db, userId: string, language: LanguageId, unitId: string, roundId: string): Promise<Map<string, AttemptRow[]>> {
  const [opened] = await db
    .select({ at: roundExtras.createdAt })
    .from(roundExtras)
    .where(
      and(eq(roundExtras.userId, userId), eq(roundExtras.language, language), eq(roundExtras.unitId, unitId), eq(roundExtras.roundId, roundId)),
    )
  const byProblem = new Map<string, AttemptRow[]>()
  if (!opened) return byProblem
  const rows = await db
    .select({ problemId: attempt.problemId, type: attempt.type, result: attempt.result, detail: attempt.detail })
    .from(attempt)
    .where(and(eq(attempt.userId, userId), eq(attempt.language, language), gte(attempt.createdAt, opened.at)))
    .orderBy(asc(attempt.id))
  for (const r of rows as AttemptRow[]) byProblem.set(r.problemId, [...(byProblem.get(r.problemId) ?? []), r])
  return byProblem
}

// 이미 푼 문제의 결과 (끝 화면, 이어서 하기).
export function outcomesOf(content: ContentBundle, attempts: Map<string, AttemptRow[]>): Record<string, StepOutcome> {
  const outcomes: Record<string, StepOutcome> = {}
  for (const [id, of] of attempts) {
    const p = Object.hasOwn(content.problems, id) ? content.problems[id] : undefined
    if (!p) continue
    const o = stepOutcome(answersNow(p, of), p.type === 'review' ? p.review.issues.length : p.type === 'brief' ? p.brief.conditions.length : 0)
    if (o) outcomes[id] = isClean(p) ? { ...o, clean: true } : o
  }
  return outcomes
}

export const getRoundOutcomes = async (db: Db, userId: string, language: LanguageId, content: ContentBundle, unitId: string, roundId: string) =>
  outcomesOf(content, await getRoundAttempts(db, userId, language, unitId, roundId))

export const getReviewAttempts = (db: Db, userId: string, language: LanguageId) => getRoundAttempts(db, userId, language, ...REVIEW_SLOT)

// 트랙 화면이 보여 주는 복습 상태: 지금 풀 문제 수와 다음 복습 시각.
export type ReviewStatus = { due: number; nextAt: Date | null }

type ReviewRows = { skills: SkillState[]; lastAttempt: Map<string, Date>; finished: Map<string, Date> }

// 배운 개념은 getLearnedConcepts와 같다: 끝낸 회차의 개념과 한 번이라도 센 개념.
const toReviewInput = (content: ContentBundle, r: ReviewRows, now: Date) => ({
  content,
  ...r,
  learned: new Set([...r.finished.keys(), ...r.skills.filter((s) => s.kind === 'concept' && s.count > 0).map((s) => s.tagId)]),
  now,
})

async function reviewInput(db: Db, userId: string, language: LanguageId, content: ContentBundle, now: Date) {
  const [skills, lastAttempt, finished] = await Promise.all([
    getSkills(db, userId, language),
    getLastAttempts(db, userId, language),
    getFinishedConcepts(db, userId, language, content),
  ])
  return toReviewInput(content, { skills, lastAttempt, finished }, now)
}

export async function getReviewStatus(db: Db, userId: string, language: LanguageId, content: ContentBundle, now: Date): Promise<ReviewStatus> {
  const input = await reviewInput(db, userId, language, content, now)
  return { due: pickReview(input).length, nextAt: nextReviewAt(input) }
}

// 모든 언어의 복습 기록을 한 번에 읽어 언어마다 지금 풀 문제를 고른다. 고르기만 하고 저장하지 않는다(저장은 openReview).
export type ReviewPlan = { ids: string[]; nextAt: Date | null }
export async function getReviewPlans(db: Db, userId: string): Promise<(language: LanguageId, content: ContentBundle, done: DoneRound[], now: Date) => ReviewPlan> {
  const [skills, attempts] = await Promise.all([
    db.select().from(skill).where(eq(skill.userId, userId)).orderBy(skill.kind, skill.tagId),
    db.select({ language: attempt.language, problemId: attempt.problemId, at: max(attempt.createdAt) }).from(attempt).where(eq(attempt.userId, userId)).groupBy(attempt.language, attempt.problemId),
  ])
  return (language, content, done, now) => {
    const input = toReviewInput(
      content,
      {
        skills: skills.filter((s) => s.language === language).map(toState),
        lastAttempt: new Map(attempts.flatMap((a) => (a.language === language && a.at ? [[a.problemId, new Date(a.at)] as const] : []))),
        finished: finishedConcepts(content, done),
      },
      now,
    )
    return { ids: pickReview(input), nextAt: nextReviewAt(input) }
  }
}

// 오늘 복습의 문제. round_extras에 저장해 새로고침해도 같은 문제가 나온다. 어느 회차도 아니라서 id는 빈 문자열이다.
const REVIEW_SLOT = ['', ''] as const

export async function openReview(
  db: Db,
  userId: string,
  language: LanguageId,
  content: ContentBundle,
  opts: { resuming: boolean; now: Date },
): Promise<string[]> {
  if (opts.resuming) {
    const [unitId, roundId] = REVIEW_SLOT
    const [row] = await db
      .select({ problems: roundExtras.problems })
      .from(roundExtras)
      .where(and(eq(roundExtras.userId, userId), eq(roundExtras.language, language), eq(roundExtras.unitId, unitId), eq(roundExtras.roundId, roundId)))
    const stored = (row?.problems ?? []).filter((id) => Object.hasOwn(content.problems, id)) // 그 뒤에 콘텐츠에서 빠진 문제는 버린다
    if (stored.length > 0) return stored
  }
  const picked = pickReview(await reviewInput(db, userId, language, content, opts.now))
  const saved = { problems: picked, createdAt: opts.now }
  await db
    .insert(roundExtras)
    .values({ userId, language, unitId: REVIEW_SLOT[0], roundId: REVIEW_SLOT[1], ...saved })
    .onConflictDoUpdate({ target: ROUND_KEY, set: saved })
  return picked
}
