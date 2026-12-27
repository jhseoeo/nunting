'use client'

import { go } from '@codemirror/lang-go'
import type { Extension } from '@uiw/react-codemirror'
import { useEffect, useState } from 'react'
import type { LanguageId } from '@/languages'

const GO = go()

// 편집기의 문법. Go 말고는 압축해 30KB쯤씩이라 그 언어를 여는 사람만 받는다. 오기 전에는 색 없이 쓸 수 있다.
const GRAMMARS: Partial<Record<LanguageId, () => Promise<Extension>>> = {
  typescript: () => import('@codemirror/lang-javascript').then((m) => m.javascript({ typescript: true })),
  python: () => import('@codemirror/lang-python').then((m) => m.python()),
}

export function useSyntax(language: LanguageId): Extension {
  const [loaded, setLoaded] = useState<Extension>([])
  const load = GRAMMARS[language]
  useEffect(() => {
    load?.().then(setLoaded, (e: unknown) => console.warn('editor grammar not loaded', e))
  }, [load])
  return load ? loaded : GO
}
