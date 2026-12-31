'use client'

import { createContext, useContext } from 'react'

// 끝 화면에서 답이 열린 문제를 다시 열었는지. 그때는 고쳐 쓴 답이 아니라 처음 낸 답을 보여 준다.
export const RecallContext = createContext(false)
export const useRecall = () => useContext(RecallContext)

// 설명 카드에서 고른 보기나 해 본 개수를 보던 화면과 함께 남긴다. 나갔다 와도 읽던 설명이 다시 숨지 않게 하려는 것이고 답으로 기록하지는 않는다.
export const KeepCardContext = createContext<(id: string, n: number) => void>(() => {})
export const useKeepCard = () => useContext(KeepCardContext)
