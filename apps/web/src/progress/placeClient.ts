'use client'

// 이 탭의 저장 줄 하나. 레슨을 옮겨 다녀도 살아 있다. 브라우저에서만 부른다(effect와 이벤트 안).
import { placePath } from '../paths.ts'
import { placeQueue, type PlaceBody, type Sent } from './placeQueue.ts'

// 서버 액션 대신 fetch를 쓴다. 서버 액션은 화면 이동과 한 줄로 서고, 탭을 닫으면 끊긴다(keepalive는 끊기지 않는다).
async function post(body: PlaceBody): Promise<Sent> {
  const r = await fetch(placePath, { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  if (r.ok) return 'saved'
  return r.status >= 500 || r.status === 429 ? 'failed' : 'refused'
}

let queue: ReturnType<typeof placeQueue> | undefined

export function places() {
  if (queue) return queue
  const q = (queue = placeQueue(post, `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`))
  window.addEventListener('pagehide', q.flush)
  window.addEventListener('online', q.resume)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && q.flush())
  return q
}
