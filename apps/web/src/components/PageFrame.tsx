import type { ReactNode } from 'react'

// 목록·안내 화면의 틀. 위는 제목과 지금 할 일, 아래는 목록이다. 내용 최대 너비 1200px, 왼쪽 정렬 (DESIGN.md Layout).
export function PageFrame({ head, children }: { head: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className="relative">
        <div className="mx-auto max-w-content px-5 pt-11 pb-4 lg:px-10">{head}</div>
      </div>
      <div className="mx-auto max-w-content px-5 py-12 lg:px-10">{children}</div>
    </>
  )
}
