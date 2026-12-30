'use client'

import { useState, type CSSProperties, type ReactNode } from 'react'
import { CodeView } from '@/code/CodeView'
import type { CodeFileView } from '@/code/highlight'
import { Scene } from './Scene'

type Text = {
  request: string
  requestText: string
  passed: string
  ask: string
  notThis: string
  reveal: string
  caught: string
  structureName: string
  instruction: string
}

// 첫 화면의 리뷰 문제 하나. 시킨 말, AI가 준 코드, 테스트 결과가 주고받은 차례로 나온다. 방문자가 줄을 눌러 본다:
// 맞는 줄이면 밑구조와 AI에게 보낼 지시가 열린다. 다른 줄은 그 자리에 "아니에요"만 남긴다. 답 보기로 바로 열 수도 있다.
export function ReviewDemo({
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
    <figure aria-label={caption} data-hero-sample className="review-demo">
      <Scene className="review-said">
        <p className="mb-2 text-soft">{text.request}</p>
        <blockquote className="bubble">{text.requestText}</blockquote>
      </Scene>
      <Scene className="review-code">
        <CodeView
          file={file}
          wrap
          onLineClick={pick}
          lineState={(n) => (solved && n === answer ? 'correct' : !solved && n === tried ? 'wrong' : 'none')}
          lineNote={(n) =>
            solved && n === answer ? (
              <span className="text-ok">{text.caught}</span>
            ) : !solved && n === tried ? (
              <span>{text.notThis}</span>
            ) : null
          }
        />
      </Scene>
      <Scene className="review-result">
        {solved ? (
          <div role="status" className="space-y-6">
            <div className="space-y-2">
              <h3 className="text-headline-md">{text.structureName}</h3>
              <p className="leading-relaxed">{structureText}</p>
            </div>
            <div className="space-y-2">
              <p>{text.instruction}</p>
              <p className="bubble">{instructionText}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p translate="no" style={{ '--i': 0 } as CSSProperties} className="test-ok">
              <b className="text-ok">ok</b>
              {'  '}example/orders{'  '}0.004s
            </p>
            <p className="text-[18px] leading-[1.7]">
              {text.passed} {text.ask}
            </p>
            <button type="button" onClick={() => setSolved(true)} className="text-btn">
              {text.reveal}
            </button>
          </div>
        )}
      </Scene>
    </figure>
  )
}
