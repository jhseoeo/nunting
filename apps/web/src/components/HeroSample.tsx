'use client'

import { useState, type ReactNode } from 'react'
import { CodeView } from '@/code/CodeView'
import type { CodeFileView } from '@/code/highlight'
import { Stamp } from './Stamp'

type Text = {
  request: string
  requestText: string
  passed: string
  ask: string
  notThis: string
  reveal: string
  caught: string
  win: string
  structureName: string
  instruction: string
}

// 첫 화면의 리뷰 문제 하나. 방문자가 줄을 눌러 본다: 맞는 줄이면 도장이 찍히고 밑구조와 AI에게 보낼 지시가 열린다.
// 다른 줄은 그 자리에 "아니에요"만 남긴다. 답 보기로 바로 열 수도 있다.
export function HeroSample({
  caption,
  file,
  answer,
  text,
  structureText,
  instructionText,
}: {
  caption: string
  file: CodeFileView
  answer: number
  text: Text
  structureText: ReactNode
  instructionText: ReactNode
}) {
  const [tried, setTried] = useState<number | null>(null)
  const [solved, setSolved] = useState(false)

  function pick(n: number) {
    if (solved) return
    if (n === answer) setSolved(true)
    else setTried(n)
  }

  return (
    <figure aria-label={caption} data-hero-sample className="grid items-start gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(320px,5fr)] lg:gap-12">
      <div className="relative min-w-0 bg-floor py-4">
      <CodeView
        file={file}
        onLineClick={pick}
        lineState={(n) => (solved && n === answer ? 'correct' : !solved && n === tried ? 'wrong' : 'none')}
        lineNote={(n) =>
          solved && n === answer ? (
            <span className="text-seal">{text.caught}</span>
          ) : !solved && n === tried ? (
            <span>{text.notThis}</span>
          ) : null
        }
      />
      {solved && <Stamp word={text.win} slam className="absolute right-3 bottom-3 w-28 lg:right-8 lg:bottom-6 lg:w-40" />}
      </div>
      <div className="space-y-6">
        <div className="space-y-2">
          <p className="font-semibold text-soft">{text.request}</p>
          <blockquote className="text-[21px] leading-[1.6] font-bold">“{text.requestText}”</blockquote>
        </div>
        {solved ? (
          <div role="status" className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-headline-md">{text.structureName}</h2>
              <p className="leading-relaxed">{structureText}</p>
            </div>
            <div className="space-y-2">
              <p>{text.instruction}</p>
              <p className="bg-floor px-4 py-3 leading-relaxed">{instructionText}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p translate="no" className="whitespace-pre font-mono text-code-sm text-soft">
              ok{'  '}example/orders{'  '}0.004s
            </p>
            <p>
              {text.passed} {text.ask}
            </p>
            <button type="button" onClick={() => setSolved(true)} className="text-btn">
              {text.reveal}
            </button>
          </div>
        )}
      </div>
    </figure>
  )
}
