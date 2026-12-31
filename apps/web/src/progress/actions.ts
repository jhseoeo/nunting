'use server'

import { requireUser } from '@/auth/server'
import { getProblem } from '@/content/server'
import { getDb } from '@/db/client'
import { openLanguage, type LanguageId } from '@/languages'
import { recordAndLearn } from '@/mastery/repo'
import type { SkillEvent } from '@/mastery/rules'

function badInput(): Error {
  return new Error('E_BAD_INPUT')
}

// 입력은 클라이언트가 보낸 것이라 믿지 않는다. 열린 언어가 아니면 E_BAD_INPUT.
function languageOf(v: unknown): LanguageId {
  const lang = openLanguage(v)
  if (!lang) throw badInput()
  return lang
}

// 퀴즈·쓰기 결과는 브라우저가 채점하므로 클라이언트가 알린다. 리뷰는 서버 채점이 직접 남긴다.
// picked는 출력 예측에서 고른 보기. 끝 화면에서 다시 볼 때 쓴다. 숙련도 변화(SkillEvent)를 돌려준다.
export async function recordAttemptAction(a: { language: string; problemId: string; result: 'correct' | 'wrong'; picked?: number }): Promise<SkillEvent[]> {
  const user = await requireUser()
  const lang = languageOf(a?.language)
  const problem = typeof a.problemId === 'string' ? getProblem(lang, a.problemId) : undefined
  if (!problem || (problem.type !== 'quiz' && problem.type !== 'write')) throw badInput()
  if (a.result !== 'correct' && a.result !== 'wrong') throw badInput()
  const picked = problem.type === 'quiz' ? a.picked : undefined
  if (picked !== undefined && !(Number.isInteger(picked) && picked >= 0 && picked < (problem.type === 'quiz' ? ('does' in problem.quiz ? problem.quiz.does : problem.quiz.choices).length : 0))) throw badInput()
  return recordAndLearn(getDb(), user.id, lang, problem, { result: a.result, ...(picked !== undefined && { detail: { picked } }) })
}
