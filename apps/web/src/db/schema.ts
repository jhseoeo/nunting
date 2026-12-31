// 앱 테이블 (진도, 시도 기록, 채점 사용량). 인증 테이블은 auth-schema.ts.
// 진도·시도·숙련도·복습은 언어마다 따로다(language). 채점 사용량은 언어와 상관없이 사용자·날짜별이다.
import { bigserial, date, index, integer, jsonb, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core'
import { user } from './auth-schema.ts'

// 회차별 진행. 마지막으로 본 회차(updatedAt 최신)와 끝낸 때. 어느 화면을 보고 있었는지는 round_place에 있다.
// step은 설명 카드를 몇 장이든 1로 세는 단계 번호다. round_place가 없던 때의 기록과 되돌린 옛 코드가 읽는다.
export const roundProgress = pgTable(
  'round_progress',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    // 학습 언어 (src/languages.ts). 처음엔 Go뿐이라 기존 행은 'go'다.
    language: text('language').notNull().default('go'),
    unitId: text('unit_id').notNull(),
    roundId: text('round_id').notNull(),
    step: integer('step').notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.language, t.unitId, t.roundId] })],
)

// 문제 시도 기록. 웹 앱 3의 숙련도·간격 반복이 이걸 읽는다.
export const attempt = pgTable(
  'attempt',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    // 학습 언어 (src/languages.ts). 처음엔 Go뿐이라 기존 행은 'go'다.
    language: text('language').notNull().default('go'),
    problemId: text('problem_id').notNull(),
    type: text('type').notNull(),
    result: text('result').notNull(), // 'correct' | 'partial' | 'wrong'
    detail: jsonb('detail'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('attempt_user_language_created_idx').on(t.userId, t.language, t.createdAt)],
)

// 하루 AI 채점 사용량 (설계 5.2 남용 방지). day는 UTC 날짜.
export const gradingUsage = pgTable(
  'grading_usage',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    day: date('day').notNull(),
    count: integer('count').notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
)

// 개념·함정별 숙련도 (설계 3.5, 7). 규칙은 src/mastery/rules.ts.
export const skill = pgTable(
  'skill',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    // 학습 언어 (src/languages.ts). 처음엔 Go뿐이라 기존 행은 'go'다.
    language: text('language').notNull().default('go'),
    kind: text('kind').notNull(), // 'concept' | 'pitfall'
    tagId: text('tag_id').notNull(),
    count: integer('count').notNull().default(0),
    problems: jsonb('problems').$type<string[]>().notNull().default([]),
    lastCountedAt: timestamp('last_counted_at', { withTimezone: true }),
    dueAt: timestamp('due_at', { withTimezone: true }),
    firstCaughtAt: timestamp('first_caught_at', { withTimezone: true }),
    masteredAt: timestamp('mastered_at', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.language, t.kind, t.tagId] })],
)

// createdAt: 회차나 오늘 복습을 새로 연 때. 그 뒤에 낸 답만 끝 화면과 이어서 하기에 보인다.
// problems: 오늘 복습(unitId와 roundId가 빈 문자열)의 문제. 새로고침해도 같은 문제가 나오게 저장한다.
// 회차 줄의 problems는 전에 레슨 끝에 덧붙이던 복습이다. 이제 읽지 않는다. 있는 자료라 지우지 않고 표 이름도 그대로 둔다.
// round_progress와 따로 두는 것은 열기만 해도 "마지막 위치"(updatedAt)가 바뀌지 않게 하려는 것.
export const roundExtras = pgTable(
  'round_extras',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    // 학습 언어 (src/languages.ts). 처음엔 Go뿐이라 기존 행은 'go'다.
    language: text('language').notNull().default('go'),
    unitId: text('unit_id').notNull(),
    roundId: text('round_id').notNull(),
    problems: jsonb('problems').$type<string[]>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.language, t.unitId, t.roundId] })],
)

// 회차마다 마지막으로 보던 화면. 끝낸 것(round_progress.completed_at)과는 다른 값이라 표를 나눴다.
// screen은 화면(문제)의 id이고 끝 화면이면 null이다. 그 화면이 레슨에서 없어졌을 때만 position(1부터)으로 가까운 화면을 찾는다.
// tab과 seq는 한 탭에서 보낸 저장이 순서가 바뀌어 도착해도 나중 것이 남게 한다. 탭이 다르면 본 때(seen_at)로 정한다.
// cards는 설명 카드에서 고른 보기나 해 본 개수. 시도 기록이 아니라서 숙련도와 복습에는 쓰지 않는다.
export const roundPlace = pgTable(
  'round_place',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    language: text('language').notNull(),
    unitId: text('unit_id').notNull(),
    roundId: text('round_id').notNull(),
    screen: text('screen'),
    position: integer('position').notNull(),
    seenAt: timestamp('seen_at', { withTimezone: true }).notNull(),
    tab: text('tab').notNull(),
    seq: integer('seq').notNull(),
    cards: jsonb('cards').$type<Record<string, number>>().notNull().default({}),
  },
  (t) => [primaryKey({ columns: [t.userId, t.language, t.unitId, t.roundId] })],
)
