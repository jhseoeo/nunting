'use client'

import { useEffect, useRef, type CSSProperties } from 'react'

const NEAR = 280 // 마우스가 이만큼(px) 안으로 오면 눈을 피한다

// 첫 화면 제목 옆의 머쓱한 AI. "읽을 줄 아세요?"라고 묻는 옆에서 그 코드를 짠 쪽이 뒷머리를 긁으며 코드를 등 뒤로 숨긴다.
// 멈춘 그림만으로도 머쓱해야 한다. 가끔 이쪽을 봤다가 얼른 피하고(landing.css), 마우스가 오면 반대쪽을 본다.
export function Awkward({ order }: { order: number }) {
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const el = ref.current!
    if (!window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width * 0.6)
      const dy = e.clientY - (r.top + r.height * 0.4)
      const near = Math.hypot(dx, dy) < NEAR
      el.toggleAttribute('data-near', near)
      el.style.setProperty('--look-x', near && dx > 0 ? '-1' : '1')
      el.style.setProperty('--look-y', near && dy < 0 ? '1' : '-0.5')
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])
  return (
    <svg ref={ref} data-awkward aria-hidden viewBox="0 0 264 292" className="awkward" style={{ '--i': order } as CSSProperties}>
      {/* 등 뒤로 숨긴 코드. 한 줄이 찔린다 */}
      <path className="awk-sheet" d="M160 190l88-10 12 88-88 12z" />
      <path className="awk-code" d="M214 203l22-3M217 221l12-2M222 256l20-3" />
      <path className="awk-code awk-pink" d="M219 239l24-3" />
      <path className="awk-edge" d="M186 168C232 170 236 206 190 222" />
      <path className="awk-limb" d="M182 168C232 168 236 206 184 224" />
      <path className="awk-body" d="M94 26Q95 18 103 19L204 34Q212 35 210 43C200 108 192 190 191 252V274Q191 290 175 290H153Q145 290 150 282L161 270V256H123V270L134 282Q139 290 131 290H107Q93 290 93 274V252C82 180 82 98 94 26Z" />
      <g className="awk-face">
        <ellipse cx="132" cy="116" rx="22" ry="24" />
        <ellipse cx="178" cy="121" rx="16" ry="22" />
        <path d="M108 90L135 76M170 79L193 94M138 173Q138 182 147 183L182 185" />
      </g>
      <g className="awk-look">
        <ellipse cx="132" cy="116" rx="9" ry="11" />
        <ellipse cx="180" cy="121" rx="7.5" ry="10.5" />
      </g>
      <path className="awk-blush" d="M104 152l-5 13M116 154l-5 13M128 156l-5 13" />
      {/* 뒷머리를 긁는 팔 */}
      <path className="awk-edge" d="M96 204C48 200 20 170 24 128Q28 104 56 64" />
      <path className="awk-limb" d="M100 204C48 200 20 170 24 128Q28 104 60 58" />
      <g className="awk-hand">
        <path className="awk-edge awk-finger" d="M70 42L100 36M72 54L104 53M72 66L98 69" />
        <path className="awk-limb awk-finger" d="M70 42L100 36M72 54L104 53M72 66L98 69" />
        <circle className="awk-body" cx="68" cy="54" r="17" />
        <path className="awk-limb awk-scratch" d="M46 24L55 34M65 10L69 23" />
      </g>
      <path className="awk-body" d="M236 54c-12 19-17 28-10 37 7 8 20 5 23-5 2-9-4-16-13-32z" />
    </svg>
  )
}
