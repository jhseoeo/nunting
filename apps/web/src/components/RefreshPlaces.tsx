'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { useRestored } from '@/learn/restored'
import { places } from '@/progress/placeClient'

// 레슨 목록이 보던 자리를 옛것으로 보여 주지 않게 한다. 뒤로 가기로 되살아났거나, 저장이 끝나기 전에 그렸거나,
// 다른 탭에서 레슨을 보다 돌아왔으면 다시 받는다. 화면에는 아무것도 그리지 않는다.
export function RefreshPlaces({ renderId }: { renderId: string }) {
  const router = useRouter()
  const restored = useRestored(renderId)
  useEffect(() => {
    let on = true
    if (restored || places().busy()) void places().settled().then(() => on && router.refresh())
    const again = () => document.visibilityState === 'visible' && router.refresh()
    const shown = (e: PageTransitionEvent) => e.persisted && router.refresh()
    document.addEventListener('visibilitychange', again)
    window.addEventListener('pageshow', shown)
    return () => {
      on = false
      document.removeEventListener('visibilitychange', again)
      window.removeEventListener('pageshow', shown)
    }
  }, [restored, router])
  return null
}
