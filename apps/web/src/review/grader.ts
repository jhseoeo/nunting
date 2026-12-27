// 채점기 고르기. PROLANG_GRADER=fake면 가짜(e2e), demo면 눌러 보는 시안용(demo.ts), 아니면 Anthropic.
// 키가 없으면(환경변수도 `ant auth login` 프로필도 없으면) 호출이 실패하고, 부르는 쪽이 줄 위치 채점으로 돌아간다.
import 'server-only'
import type { ReviewGrader } from './ai'
import { anthropicGrader } from './anthropic'
import { demoGrader } from './demo'
import { fakeGrader } from './fake'

export function getGrader(): ReviewGrader {
  if (process.env.PROLANG_GRADER === 'demo') return demoGrader
  return process.env.PROLANG_GRADER === 'fake' ? fakeGrader : anthropicGrader
}
