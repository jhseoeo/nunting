'use client'

import { useEffect, useRef, type ReactNode } from 'react'

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// 스크롤해서 들어오면 안의 것이 튀어나오는 구간 (DESIGN.md Motion). 어떻게 나오는지는 landing.css가 구간마다 따로 정한다.
// 서버가 그린 모습은 다 나온 모습이다. 켜진 뒤에 아직 화면 아래에 있는 것만 숨겼다가(data-scene="wait") 들어올 때 낸다("play").
// 그래서 스크립트가 없거나 늦어도 글이 보인다. 빨리 지나친 것과 초점이 들어온 것은 움직임 없이 바로 다 보인다.
// each면 바로 아래 자식마다 따로 낸다. 한꺼번에 여럿이 들어오면 차례로 나온다(--turn).
export function Scene({ each = false, className, children }: { each?: boolean; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = ref.current!
    if (calm()) return
    const items = (each ? [...root.children] : [root]) as HTMLElement[]
    const waiting = items.filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.9)
    const show = (el: HTMLElement) => {
      delete el.dataset.scene
      watch.unobserve(el)
    }
    // 위쪽 여백을 크게 잡아서 지나친 것도 들어온 것으로 센다
    const watch = new IntersectionObserver(
      (entries) => {
        let turn = 0
        for (const { isIntersecting, boundingClientRect, target } of entries) {
          const el = target as HTMLElement
          if (!isIntersecting) continue
          if (boundingClientRect.bottom < 0) {
            show(el)
            continue
          }
          el.style.setProperty('--turn', String(turn++))
          el.dataset.scene = 'play'
          watch.unobserve(el)
        }
      },
      { rootMargin: '1000000px 0px -14% 0px' },
    )
    for (const el of waiting) {
      el.dataset.scene = 'wait'
      watch.observe(el)
    }
    const focused = (e: FocusEvent) => {
      const el = items.find((i) => i.contains(e.target as Node))
      if (el?.dataset.scene === 'wait') show(el)
    }
    root.addEventListener('focusin', focused)
    return () => {
      watch.disconnect()
      root.removeEventListener('focusin', focused)
      for (const el of waiting) delete el.dataset.scene
    }
  }, [each])
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}
