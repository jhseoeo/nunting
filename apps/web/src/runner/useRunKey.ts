'use client'

import { useEffect, useRef, type RefObject } from 'react'

// Cmd/Ctrl+Enter로 실행한다. 초점이 어디 있든 지금 보이는 단계의 코드만 돈다. 편집기와 버튼보다 먼저 받아서 줄이 늘거나 답이 골라지지 않는다.
export function useRunKey(panel: RefObject<HTMLElement | null>, run: () => void) {
  const latest = useRef(run)
  useEffect(() => {
    latest.current = run
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || !(e.metaKey || e.ctrlKey) || e.isComposing || !panel.current?.offsetParent) return
      e.preventDefault()
      e.stopPropagation()
      if (!e.repeat) latest.current()
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [panel])
}
