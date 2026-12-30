'use client'

import type { KeyboardEvent } from 'react'
import type { FoldView } from '@/content/folds'
import { InlineMarkdown, Markdown } from '@/markdown/Markdown'

// 접어 둔 질문. 누르면 그 자리에서 답이 펼쳐진다. 몰라도 풀 수 있는 것만 여기 있다 (DESIGN.md 접는 질문).
// after: 답한 뒤에 나올 것. 답하기 전에는 앞의 것만 그린다.
export function Folds({ folds, after = false }: { folds?: FoldView[]; after?: boolean }) {
  const here = folds?.filter((f) => !!f.after === after) ?? []
  if (here.length === 0) return null
  return (
    <div data-folds className="folds">
      {here.map((f) => (
        <details key={f.ask} className="fold" onKeyDown={close}>
          <summary>
            <span>
              <InlineMarkdown source={f.ask} />
            </span>
          </summary>
          <div className="fold-answer">
            <Markdown source={f.answer} />
          </div>
        </details>
      ))}
    </div>
  )
}

// Esc로 닫고 질문으로 돌아온다. 닫힌 글 안에 초점이 남지 않게 한다.
function close(e: KeyboardEvent<HTMLDetailsElement>) {
  if (e.key !== 'Escape' || !e.currentTarget.open) return
  e.stopPropagation()
  e.currentTarget.open = false
  e.currentTarget.querySelector('summary')!.focus({ preventScroll: true })
}
