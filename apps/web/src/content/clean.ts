import type { Problem } from './schema.ts'

// 고칠 것 없는 리뷰 (SCHEMA.md ReviewSpec의 clean). 도감 횟수에 넣지 않는다. 레슨에 넣으면 그 레슨의 리뷰는 모두 개수를 숨긴다(learn/steps.tsx).
export const isClean = (p: Problem): boolean => p.type === 'review' && p.review.clean !== undefined
