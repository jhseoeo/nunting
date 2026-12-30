'use client'

import { useEffect } from 'react'

// 워드마크의 눈동자가 스크롤을 따라 글줄을 읽는다: 왼쪽에서 오른쪽으로 가다가 다음 줄 처음으로 돌아온다. 아래로 갈수록 시선도 내려간다.
export function Gaze() {
  useEffect(() => {
    const mark = document.querySelector<SVGElement>('[data-site-belt] [data-wordmark]')
    if (!mark || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const look = () => {
      frame = 0
      const line = window.scrollY / (window.innerHeight * 0.5)
      const page = window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      mark.style.setProperty('--gaze-x', String((line % 1) * 2 - 1))
      mark.style.setProperty('--gaze-y', String(page * 2 - 1))
    }
    const onScroll = () => {
      frame ||= requestAnimationFrame(look)
    }
    look()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])
  return null
}
