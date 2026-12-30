import type { ReactNode } from 'react'

// 회차 작업대 (DESIGN.md Layout 회차): 왼쪽은 코드와 출력 칸, 오른쪽은 읽을 글과 할 일. 글을 읽는 동안 코드가 옆에 보여야 해서 나란히 둔다.
// 두 열은 화면 높이 안에서 따로 스크롤한다. 코드가 없으면 한 열. 모든 단계가 같은 비율을 써서 단계를 넘길 때 경계선이 움직이지 않는다.
// 좁은 화면(1024px 미만)에서는 코드 다음에 글이 이어지고 페이지가 통째로 스크롤된다. first는 좁은 화면에서 코드보다 먼저 읽을 글이다.
// 리뷰의 요청이 그렇다. 코드가 길면 무엇을 시켰는지 모른 채 끝까지 내려가야 한다.
export function Workspace({ code, first, children }: { code?: ReactNode; first?: ReactNode; children: ReactNode }) {
  if (!code) {
    return (
      <div data-scroll className="lg:h-full lg:overflow-y-auto">
        <div className="reading mx-auto max-w-3xl">{children}</div>
      </div>
    )
  }
  return (
    <div className="max-lg:flex max-lg:flex-col lg:grid lg:h-full lg:grid-cols-[minmax(0,6fr)_minmax(420px,5fr)]">
      <div data-scroll data-code-column className="min-w-0 space-y-4 bg-floor py-5 lg:min-h-0 lg:scroll-pb-24 lg:overflow-y-auto">
        {code}
      </div>
      <div data-scroll data-task-column className={`reading min-w-0 lg:min-h-0 lg:overflow-y-auto ${first ? 'max-lg:contents' : ''}`}>
        {first ? (
          <>
            <div className="reading-part max-lg:-order-1">{first}</div>
            <div className="reading-part">{children}</div>
          </>
        ) : (
          children
        )}
      </div>
    </div>
  )
}
