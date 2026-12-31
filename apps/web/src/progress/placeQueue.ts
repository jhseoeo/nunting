// 보던 화면을 서버로 보내는 줄. 화면은 저장을 기다리지 않고 바로 넘어간다.
// 한 번에 하나씩 보내고, 보내는 동안 쌓인 것은 레슨마다 마지막 것 하나로 합친다. 탭을 닫을 때 남은 것은 한꺼번에 보낸다(flush).
// 실패하면 간격을 늘려 다시 보낸다. 받을 수 없다는 답(로그인이 풀림, 없는 화면)이면 버린다.
import type { LanguageId } from '../languages.ts'

export type RoundKey = { language: LanguageId; unitId: string; roundId: string }
// screen: 보는 화면(문제)의 id, 끝 화면이면 null. done: 문제를 다 풀고 끝 화면에 왔다. fresh: 레슨을 새로 열었다. cards: 설명 카드에서 고른 것.
export type Seen = { screen: string | null; done?: boolean; fresh?: boolean; cards?: Record<string, number> }
// age: 본 뒤로 지난 시간(ms). 기기의 시계가 틀려도 서버가 본 때를 셈할 수 있게 시각 대신 보낸다.
export type PlaceBody = RoundKey & { screen: string | null; done: boolean; fresh: boolean; cards: Record<string, number>; tab: string; seq: number; age: number }
export type Sent = 'saved' | 'refused' | 'failed'

type Entry = Omit<PlaceBody, 'age'> & { at: number }

const RETRY_MS = [2_000, 5_000, 15_000, 60_000]

export function placeQueue(post: (body: PlaceBody) => Promise<Sent>, tab: string) {
  const waiting = new Map<string, Entry>()
  const flying = new Map<string, Entry>() // 보내고 답을 기다리는 것. 레슨마다 마지막 것만 있으면 된다
  let sending = 0
  let seq = 0
  let failures = 0
  let retry: ReturnType<typeof setTimeout> | undefined
  let idle: (() => void)[] = []

  const keyOf = (r: RoundKey) => `${r.language}/${r.unitId}/${r.roundId}`

  // 나중에 본 화면을 남기고, 끝냄과 카드에서 고른 것은 잃지 않는다. 새로 열었으면 그 전에 고른 것은 버린다.
  function merge(old: Entry | undefined, next: Entry): Entry {
    if (!old || next.fresh) return { ...next, done: next.done || !!old?.done }
    return { ...next, done: old.done || next.done, fresh: old.fresh, cards: { ...old.cards, ...next.cards } }
  }

  async function send(key: string, entry: Entry) {
    waiting.delete(key)
    flying.set(key, entry)
    sending++
    const { at, ...body } = entry
    const sent = await post({ ...body, age: Date.now() - at }).catch((): Sent => 'failed')
    sending--
    if (flying.get(key) === entry) flying.delete(key)
    if (sent === 'refused') console.warn('place not saved')
    if (sent !== 'failed') failures = 0
    else {
      const newer = waiting.get(key)
      waiting.set(key, newer ? merge(entry, newer) : entry)
      retry ??= setTimeout(resume, RETRY_MS[Math.min(failures++, RETRY_MS.length - 1)])
    }
    pump()
  }

  function pump() {
    const [first] = waiting
    if (sending === 0 && !retry && first) void send(...first)
    if (sending > 0 || (first && !retry)) return
    // 다 보냈거나 실패해서 쉬는 중이다. 기다리던 화면을 풀어 준다.
    for (const done of idle) done()
    idle = []
  }

  // 쉬지 않고 바로 다시 보낸다 (시간이 됐거나 인터넷이 돌아왔을 때).
  function resume() {
    clearTimeout(retry)
    retry = undefined
    pump()
  }

  return {
    see(round: RoundKey, { screen, done = false, fresh = false, cards = {} }: Seen) {
      const { language, unitId, roundId } = round
      const key = keyOf(round)
      waiting.set(key, merge(waiting.get(key), { language, unitId, roundId, screen, done, fresh, cards, tab, seq: ++seq, at: Date.now() }))
      resume() // 실패해서 쉬는 중이어도 화면을 넘기면 다시 보내 본다
    },
    // 탭이 닫히거나 가려진다. 차례를 기다리지 않고 모두 보낸다. 순서는 서버가 seq로 가린다.
    flush() {
      for (const [key, entry] of [...waiting]) void send(key, entry)
    },
    resume,
    // 아직 저장됐다는 답을 못 받은 마지막 화면. 없으면 undefined.
    unsaved: (round: RoundKey): Seen | undefined => waiting.get(keyOf(round)) ?? flying.get(keyOf(round)),
    busy: () => sending > 0 || waiting.size > 0,
    settled: () => new Promise<void>((resolve) => (sending > 0 || (waiting.size > 0 && !retry) ? idle.push(resolve) : resolve())),
  }
}
