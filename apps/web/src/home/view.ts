// 메인(/)이 무엇을 보일지 정한다. 기록과 콘텐츠만 받는 순수 함수라 상태마다 테스트로 본다 (test/home-view.test.ts).
import type { ContentBundle } from '../content/build.ts'
import { lessonOrder } from '../content/outline.ts'
import type { Locale } from '../i18n/locale.ts'
import { LANGUAGES, type LanguageId } from '../languages.ts'
import { roundLabel } from '../learn/roundLabel.ts'
import { roundPath } from '../paths.ts'
import { continueTarget, type LessonRef } from '../progress/continue.ts'
import type { LanguageRecord } from '../progress/home.ts'
import { lessonScreens } from '../progress/place.ts'

export type Lesson = { name: string; href: string }

// 한 언어에서 지금 펼칠 레슨.
// seen: 보던 중. again: 끝낸 레슨을 다시 보던 중. unsolved: 끝까지 봤지만 푼 문제가 없다. next: 보던 레슨을 끝내서 다음 레슨을 권한다.
// n: 펼칠 화면(1부터). screen: 카드에 코드를 보일 문제의 id.
export type Seat = Lesson & {
  kind: 'seen' | 'again' | 'unsolved' | 'next'
  n: number
  total: number
  screen: string
  finished: string | null // 방금 끝낸 레슨. next일 때만
  next: Lesson | null // 함께 권할 다음 레슨. 레슨을 보던 중이면 없다
}

export type LanguageView = {
  id: LanguageId
  name: string
  open: boolean
  failed: boolean // 기록을 읽지 못했다
  started: boolean
  total: number
  done: number
  seat: Seat | null // 아직 안 열었거나 다 끝냈으면 null
  upcoming: { kind: 'first' | 'next'; name: string } | null // 언어를 고르는 줄에 적을 레슨
  due: string[]
}

const keyOf = (r: LessonRef) => `${r.unitId}/${r.roundId}`

function languageView(id: LanguageId, name: string, content: ContentBundle, r: LanguageRecord | null, locale: Locale): LanguageView {
  const order = lessonOrder(content.curriculum)
  const base = { id, name, open: true, total: order.length }
  if (!r) return { ...base, failed: true, started: false, done: 0, seat: null, upcoming: null, due: [] }
  const find = (ref: LessonRef | null) => ref && (order.find((l) => keyOf(l) === keyOf(ref)) ?? null)
  const label = (l: (typeof order)[number]) => roundLabel(l.round, content.concepts, locale)
  const lesson = (ref: LessonRef | null): Lesson | null => {
    const l = find(ref)
    return l && { name: label(l), href: roundPath(id, l.unitId, l.roundId) }
  }
  const { last } = r.progress
  const lastPlace = last && r.places.get(keyOf(last))
  const { here, next } = continueTarget(content.curriculum, r.progress, !!lastPlace && lastPlace.completed && lastPlace.index === lastPlace.total)
  const target = find(here ?? next)
  const nextName = lesson(next)?.name

  let seat: Seat | null = null
  if (target) {
    const place = r.places.get(keyOf(target))
    const ids = lessonScreens(target.round)
    const kind = !place ? (here ? 'seen' : 'next') : place.index >= place.total ? 'unsolved' : place.completed ? 'again' : 'seen'
    const index = Math.min(place?.index ?? 0, ids.length - 1)
    seat = {
      ...lesson(target)!,
      kind,
      n: Math.min((place?.index ?? 0) + 1, place?.total ?? ids.length),
      total: place?.total ?? ids.length,
      // 안 풀고 끝까지 봤으면 아직 안 푼 첫 문제의 코드를 보인다
      screen: kind === 'unsolved' ? (target.round.practice[0] ?? target.round.assessment[0] ?? target.round.card) : ids[index]!,
      finished: kind === 'next' && last && r.progress.completed.includes(keyOf(last)) ? (lesson(last)?.name ?? null) : null,
      next: here && (kind === 'again' || kind === 'unsolved') ? lesson(next) : null,
    }
  }
  return {
    ...base,
    failed: false,
    started: last !== null,
    done: order.filter((l) => r.progress.completed.includes(keyOf(l))).length,
    seat,
    upcoming: !last ? (order[0] ? { kind: 'first', name: label(order[0]) } : null) : here && nextName ? { kind: 'next', name: nextName } : null,
    due: r.review.ids,
  }
}

export type HomeView = {
  languages: LanguageView[]
  seats: (LanguageView & { seat: Seat })[] // 마지막으로 본 언어부터
  due: LanguageView[] // 마지막으로 본 언어부터
  newcomer: boolean
  failed: boolean // 읽지 못한 언어가 있다
  finished: LanguageView[] // 레슨을 모두 끝낸 언어
  allDone: boolean // 열린 언어를 모두 끝냈다
  nextAt: string | null
}

export function homeView(records: Map<LanguageId, LanguageRecord | null>, contentOf: (l: LanguageId) => ContentBundle, locale: Locale): HomeView {
  const languages = LANGUAGES.map((l): LanguageView =>
    l.status === 'open'
      ? languageView(l.id, l.name, contentOf(l.id), records.get(l.id) ?? null, locale)
      : { id: l.id, name: l.name, open: false, failed: false, started: false, total: 0, done: 0, seat: null, upcoming: null, due: [] },
  )
  const seenAt = (l: LanguageView) => records.get(l.id)?.lastAt ?? 0
  const recent = languages.filter((l) => l.open).sort((a, b) => seenAt(b) - seenAt(a))
  const finished = recent.filter((l) => l.total > 0 && l.done === l.total)
  const times = [...records.values()].flatMap((r) => r?.review.nextAt?.getTime() ?? [])
  return {
    languages,
    seats: recent.filter((l): l is LanguageView & { seat: Seat } => l.seat !== null),
    due: recent.filter((l) => l.due.length > 0),
    newcomer: recent.every((l) => !l.started && !l.failed && l.due.length === 0),
    failed: recent.some((l) => l.failed),
    finished,
    allDone: finished.length === recent.length,
    nextAt: times.length > 0 ? new Date(Math.min(...times)).toISOString() : null,
  }
}
