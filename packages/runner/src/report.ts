import type { TestOutcome } from './types.ts'

// 테스트를 돌린 터미널에 나왔을 글. 도구가 찍은 글이 있으면(Go의 -test.v) 그대로이고, 없으면 테스트마다 한 줄씩 적는다.
// 같은 형식을 파이프라인의 reportLines(lang_node.go)도 쓴다. 문제의 expectedOutput이 화면과 같아야 해서다.
export function reportOf(outcome: Extract<TestOutcome, { kind: 'tested' }>): string {
  if (outcome.report !== undefined) return outcome.report
  return outcome.tests
    .map((t) => {
      const text = t.output.replace(/\n+$/, '')
      const out = !t.passed && text ? text.split('\n').map((l) => `    ${l}\n`).join('') : ''
      return `${t.skipped ? 'SKIP' : t.passed ? 'PASS' : 'FAIL'} ${t.name}\n${out}`
    })
    .join('')
}
