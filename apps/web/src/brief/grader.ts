// 채점기 고르기. PROLANG_GRADER=fake면 가짜(e2e), demo면 눌러 보는 시안용(demo.ts), 아니면 Anthropic (리뷰 grader.ts와 같은 규칙).
import 'server-only'
import type { BriefGrader } from './ai'
import { anthropicBriefGrader } from './anthropic'
import { demoBriefGrader } from './demo'
import { fakeBriefGrader } from './fake'

export function getBriefGrader(): BriefGrader {
  if (process.env.PROLANG_GRADER === 'demo') return demoBriefGrader
  return process.env.PROLANG_GRADER === 'fake' ? fakeBriefGrader : anthropicBriefGrader
}
