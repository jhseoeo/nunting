'use client'

import { useEffect, useState } from 'react'

// 브라우저의 뒤로·앞으로 가기는 서버에 다시 묻지 않고 전에 받은 화면을 그대로 되살린다. 그 사이에 본 화면과 푼 답이 빠져 있다.
// 서버가 그릴 때마다 붙인 id를 이미 본 적이 있으면 그렇게 되살아난 것이다.
const shown = new Set<string>()

export function useRestored(renderId: string): boolean {
  const [restored] = useState(() => shown.has(renderId))
  useEffect(() => void shown.add(renderId), [renderId])
  return restored
}
