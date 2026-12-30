'use client'

import { useLayoutEffect, useRef, useState } from 'react'

// 코드의 식 하나와 그 자리에서 나온 값. col은 줄 안에서 식이 시작하는 칸(0부터, 탭은 4칸). file이 없으면 첫 파일이다.
export type CodeValue = { file?: string; line: number; col: number; expr: string; value: string }

// 줄 밑에 끼워 넣는 값. 식의 폭만큼 꺾쇠를 대고 값을 매단다. 줄이 접히는 좁은 화면에서는 자리가 안 맞으므로 식과 값을 나란히 적는다.
export function Values({ values }: { values: CodeValue[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [narrow, setNarrow] = useState(false)
  const end = Math.max(...values.map((v) => v.col + v.expr.length)) + 2
  useLayoutEffect(() => {
    const el = ref.current!
    const measure = () => {
      const ch = el.querySelector<HTMLElement>('[data-ruler]')!.offsetWidth / 10
      if (el.clientWidth > 0) setNarrow(end * ch > el.clientWidth)
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [end])
  return (
    <div ref={ref} data-values>
      <span aria-hidden data-ruler className="invisible absolute w-[10ch] font-mono" />
      {narrow ? (
        <div className="value-list">
          {values.map((v) => (
            <span key={v.col} data-value={v.expr}>
              {v.expr} <b className="value-tag">{v.value}</b>
            </span>
          ))}
        </div>
      ) : (
        <div className="values">
          {values.map((v) => (
            <span key={v.col} data-value={v.expr} style={{ left: `${v.col}ch`, width: `${v.expr.length}ch` }}>
              <span className="sr-only">{v.expr} </span>
              <b className="value-tag">{v.value}</b>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
