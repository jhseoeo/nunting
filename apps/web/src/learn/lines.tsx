'use client'

import { createContext, useContext, type ReactNode } from 'react'

// 글이 말하는 줄을 왼쪽 코드에서 밝힌다. 글에는 [6번 줄](#L6)이나 [6~9번 줄](#L6-L9)로 적는다 (content/SCHEMA.md).
// 번호는 처음 코드의 것이고, 코드를 고쳐 줄이 밀리면 LiveCode가 따라간다.
export type LineRange = [number, number]
export const PointLines = createContext<((lines: LineRange | null) => void) | null>(null)

export function lineRange(href: string | undefined): LineRange | null {
  const m = /^#L(\d+)(?:-L(\d+))?$/.exec(href ?? '')
  return m && [Number(m[1]), Number(m[2] ?? m[1])]
}

// 옆에 코드가 없는 자리(틀린 뒤 다시 펼친 카드)에서는 그냥 글자다.
export function LineRef({ lines, children }: { lines: LineRange; children: ReactNode }) {
  const point = useContext(PointLines)
  if (!point) return children
  return (
    <button type="button" data-line-ref={lines.join('-')} onPointerEnter={() => point(lines)} onPointerLeave={() => point(null)} onFocus={() => point(lines)} onBlur={() => point(null)} onClick={() => point(lines)} className="line-ref">
      {children}
    </button>
  )
}
