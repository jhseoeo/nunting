'use client'

import { useState } from 'react'
import type { ProblemView } from '@/content/views'
import { recordAttemptAction } from '@/progress/actions'
import { useCombo } from './combo'
import { useLanguage } from './LanguageProvider'
import type { SavedQuiz } from './savedAnswer'
import { CardRecall } from './CardRecall'
import type { LessonCard } from './lessonCard'
import { Predict } from './Predict'

// 출력이나 무엇을 하는 코드인지 고르는 퀴즈. 한 번 고르면 잠그고 정답·해설을 보여 준다. card: 틀렸을 때 답 밑에 둘 설명 카드.
// saved: 새로고침하기 전에 고른 답.
export function QuizStep({ view, card, saved }: { view: Extract<ProblemView, { type: 'quiz' }>; card?: LessonCard; saved?: SavedQuiz }) {
  const language = useLanguage()
  const [picked, setPicked] = useState<number | null>(saved?.picked ?? null)
  const { report } = useCombo()
  function pick(i: number) {
    setPicked(i)
    report(i === view.answer ? 'correct' : 'wrong')
    recordAttemptAction({ language, problemId: view.id, result: i === view.answer ? 'correct' : 'wrong', picked: i }).catch((e: unknown) =>
      console.warn('attempt not saved', e),
    )
  }
  return (
    <Predict code={view.code} intro={view.prompt} does={view.does} question={view.question} choices={view.choices} answer={view.answer} explanation={view.explanation} figure={view.figure} values={view.values} folds={view.folds} picked={picked} onPick={pick}>
      {picked !== null && picked !== view.answer && card && <CardRecall cards={[card]} />}
    </Predict>
  )
}
