'use client'

import { createContext, Fragment, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

// 글이 말하는 줄을 왼쪽 코드에서 밝힌다. 글에는 [6번 줄](#L6)이나 [6~9번 줄](#L6-L9)로 적는다 (content/SCHEMA.md).
// 파일이 여럿이면 [store.go 6번 줄](#store.go:L6)처럼 파일도 적는다. 누르면 그 파일이 열린다.
// 번호는 처음 코드의 것이고, 코드를 고쳐 줄이 밀리면 LiveCode가 따라간다.
export type LineRange = [number, number]
// file이 없으면 하나뿐인 파일이다. now: 고친 코드의 번호다 (실행 에러가 가리키는 줄).
export type Place = { file?: string; lines: LineRange; now?: boolean }
export const PointLines = createContext<((place: Place | null, open?: boolean) => void) | null>(null)
// 파일이 여럿일 때 실행 결과의 "store.go:6:2"를 누르는 글자로 만든다 (Places)
const OpenPlace = createContext<{ files: string[]; go: (place: Place) => void } | null>(null)

export function linePlace(href: string | undefined): Place | null {
  const m = /^#(?:([^:]+):)?L(\d+)(?:-L(\d+))?$/.exec(href ?? '')
  return m && { ...(m[1] && { file: decodeURIComponent(m[1]) }), lines: [Number(m[2]), Number(m[3] ?? m[2])] }
}

// 코드 패널에서 연 파일과 가리키는 줄. 글, 실행 결과, 지시 목록이 다른 파일의 줄로 데려간다.
export type FileNav = { files: string[]; open: string; setOpen: (file: string) => void; place: Place | null; point: (place: Place | null, open?: boolean) => void; go: (place: Place) => void }
export function useFileNav(files: { name: string }[], first = files[0]!.name): FileNav {
  const [open, setOpen] = useState(first)
  const [place, setPlace] = useState<Place | null>(null)
  // 지나가기만 할 때는 파일을 바꾸지 않는다. 읽던 코드가 사라진다.
  const point = useCallback((p: Place | null, click = false) => {
    if (click && p?.file) setOpen(p.file)
    setPlace(p)
  }, [])
  const go = useCallback((p: Place) => point(p, true), [point])
  return { files: files.map((f) => f.name), open, setOpen, place, point, go }
}

// 파일이 여럿인 코드 옆의 글과 실행 결과를 감싼다.
export function PlaceLinks({ nav, children }: { nav: FileNav; children: ReactNode }) {
  const names = nav.files.join('\n')
  const value = useMemo(() => ({ files: names.split('\n'), go: nav.go }), [names, nav.go])
  return <OpenPlace value={value.files.length > 1 ? value : null}>{children}</OpenPlace>
}

// 옆에 코드가 없는 자리(틀린 뒤 다시 펼친 카드)에서는 그냥 글자다.
export function LineRef({ place, children }: { place: Place; children: ReactNode }) {
  const point = useContext(PointLines)
  if (!point) return children
  return (
    <button type="button" data-line-ref={place.lines.join('-')} onPointerEnter={() => point(place)} onPointerLeave={() => point(null)} onFocus={() => point(place)} onBlur={() => point(null)} onClick={() => point(place, true)} className="line-ref">
      {children}
    </button>
  )
}

// 컴파일러와 테스트가 적은 "store.go:6:2"를 누르면 그 줄로 간다. 파일이 하나면 글자 그대로다.
export function Places({ text }: { text: string }) {
  const at = useContext(OpenPlace)
  if (!at) return text
  const names = at.files.map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  // split의 묶음은 셋씩 온다: 앞의 글, 파일, 줄
  const parts = text.split(new RegExp(`(?<![\\w-])(${names}):(\\d+)`))
  return parts.map((part, i) => {
    if (i % 3 === 2) return null
    if (i % 3 === 0) return <Fragment key={i}>{part}</Fragment>
    const line = Number(parts[i + 1])
    return (
      <button key={i} type="button" data-place={`${part}:${line}`} onClick={() => at.go({ file: part, lines: [line, line], now: true })} className="cursor-pointer underline underline-offset-4">
        {part}:{line}
      </button>
    )
  })
}
